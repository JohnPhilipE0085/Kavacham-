
import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import DatabaseError
from django.http import JsonResponse
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination

from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from admin_page.presentation.serializers import (
    AdminCitizenSerializer,
    AdminLoginSerializer,
    AdminOfficerSerializer,
    AdminProfileSerializer,
)

from admin_page.presentation.authentication import AdminCookieJWTAuthentication

from admin_page.infrastructure.repositories import (
    AdminAuthenticationRepository,
    AdminProfileRepository,
    AdminUserManagementRepository,
)

from admin_page.application.use_cases import (
    AdminLoginUseCase,
    GetAdminProfileUseCase,
    AdminUserManagementUseCase,
    ListAdminCitizensUseCase,
    ListAdminOfficersUseCase,
)

from admin_page.domain.exceptions import (
    InvalidAdminCredentialsError,
    AdminPermissionDeniedError,
)


logger = logging.getLogger(__name__)

ADMIN_ACCESS_COOKIE = "admin_access_token"
ADMIN_REFRESH_COOKIE = "admin_refresh_token"


def _get_admin_user_from_token(token_class, raw_token):

    if not raw_token:
        return None

    user_model = get_user_model()

    try:
        token = token_class(raw_token)
        user = user_model.objects.get(pk=token["user_id"])

    except (
        TokenError,
        user_model.DoesNotExist,
        KeyError,
        TypeError,
        ValueError,
    ):
        return None

    if not user.is_active or not user.is_staff:
        return None

    return user


def _set_access_cookie(response, access_token):

    response.set_cookie(
        key=ADMIN_ACCESS_COOKIE,
        value=str(access_token),
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        max_age=15 * 60,
    )


def _set_refresh_cookie(response, refresh_token):

    response.set_cookie(
        key=ADMIN_REFRESH_COOKIE,
        value=str(refresh_token),
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        max_age=7 * 24 * 60 * 60,
    )


def _clear_admin_cookies(response):

    response.delete_cookie(ADMIN_ACCESS_COOKIE, samesite="Lax")
    response.delete_cookie(ADMIN_REFRESH_COOKIE, samesite="Lax")


class AdminLoginView(APIView):

    authentication_classes = []
    permission_classes = []

    def post(self, request):

        serializer = AdminLoginSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        credentials = serializer.validated_data

        repository = AdminAuthenticationRepository()
        use_case = AdminLoginUseCase(repository)

        try:

            user = use_case.execute(
                username=credentials["username"],
                password=credentials["password"]
            )

        except InvalidAdminCredentialsError as e:

            return Response(
                {"message": str(e)},
                status=status.HTTP_401_UNAUTHORIZED
            )

        except AdminPermissionDeniedError as e:

            return Response(
                {"message": str(e)},
                status=status.HTTP_403_FORBIDDEN
            )

        refresh = RefreshToken.for_user(user)
        access = refresh.access_token

        response = Response(
            {
                "message": "Admin login successful.",
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                }
            },
            status=status.HTTP_200_OK
        )

        _set_access_cookie(response, access)
        _set_refresh_cookie(response, refresh)

        return response


class AdminSessionView(APIView):

    authentication_classes = []
    permission_classes = []

    def get(self, request):

        access_token = request.COOKIES.get(ADMIN_ACCESS_COOKIE)

        user = _get_admin_user_from_token(
            AccessToken,
            access_token
        )

        refreshed_access_token = None

        if user is None:

            refresh_token = request.COOKIES.get(ADMIN_REFRESH_COOKIE)

            user = _get_admin_user_from_token(
                RefreshToken,
                refresh_token
            )

            if user is not None:
                refreshed_access_token = RefreshToken(
                    refresh_token
                ).access_token

        if user is None:

            response = Response(
                {"message": "Admin authentication is required."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

            _clear_admin_cookies(response)

            return response

        response = Response(
            {
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                }
            },
            status=status.HTTP_200_OK,
        )

        if refreshed_access_token is not None:
            _set_access_cookie(response, refreshed_access_token)

        return response


class AdminLogoutView(APIView):

    authentication_classes = []
    permission_classes = []

    @method_decorator(csrf_protect)
    def post(self, request):

        refresh_token = request.COOKIES.get(ADMIN_REFRESH_COOKIE)

        if refresh_token and _get_admin_user_from_token(
            RefreshToken,
            refresh_token
        ):

            try:
                RefreshToken(refresh_token).blacklist()

            except TokenError:
                pass

            except DatabaseError:
                return Response(
                    {
                        "message": (
                            "Logout could not be completed. "
                            "Please try again."
                        )
                    },
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

        response = Response(
            {"message": "Admin logout successful."},
            status=status.HTTP_200_OK,
        )

        _clear_admin_cookies(response)

        return response


@ensure_csrf_cookie
def admin_csrf_cookie(request):

    return JsonResponse(
        {"message": "CSRF cookie set."}
    )


class AdminProfileView(APIView):

    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):

        repository = AdminProfileRepository()
        use_case = GetAdminProfileUseCase(repository)

        result = use_case.execute(request.user.id)

        if result is None:
            return Response(
                {"message": "Admin profile not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = AdminProfileSerializer(data=result)
        serializer.is_valid(raise_exception=True)

        return Response(
            serializer.validated_data,
            status=status.HTTP_200_OK
        )


class AdminAccountPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = None
    max_page_size = 50


class AdminCitizenListView(APIView):

    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        repository = AdminUserManagementRepository()
        use_case = ListAdminCitizensUseCase(repository)
        paginator = AdminAccountPagination()

        page = paginator.paginate_queryset(
            use_case.execute(),
            request,
            view=self,
        )
        serializer = AdminCitizenSerializer(page, many=True)

        return paginator.get_paginated_response(serializer.data)


class AdminOfficerListView(APIView):

    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        repository = AdminUserManagementRepository()
        use_case = ListAdminOfficersUseCase(repository)
        paginator = AdminAccountPagination()

        page = paginator.paginate_queryset(
            use_case.execute(),
            request,
            view=self,
        )
        serializer = AdminOfficerSerializer(page, many=True)

        return paginator.get_paginated_response(serializer.data)


class AdminAccountStatusView(APIView):

    authentication_classes = [AdminCookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    @method_decorator(csrf_protect)
    def patch(self, request, account_type, action, user_id):

        # Ensure only admin accounts can perform this operation.
        if not request.user.is_staff:
            return Response(
                {"message": "Admin permission required."},
                status=status.HTTP_403_FORBIDDEN
            )

        repository = AdminUserManagementRepository()

        use_case = AdminUserManagementUseCase(repository)

        try:

            result = use_case.execute(
                user_id=user_id,
                account_type=account_type,
                action=action,
            )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except ValueError as e:

            message = str(e)

            if message == "Account not found.":
                return Response(
                    {"message": message},
                    status=status.HTTP_404_NOT_FOUND
                )

            return Response(
                {"message": message},
                status=status.HTTP_400_BAD_REQUEST
            )

        except DatabaseError:

            logger.exception(
                "Database error while changing account status."
            )

            return Response(
                {"message": "Unable to update account status."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    