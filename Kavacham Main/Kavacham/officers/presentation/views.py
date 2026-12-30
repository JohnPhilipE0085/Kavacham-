from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import DatabaseError
from django.http import JsonResponse
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from officers.models import OfficerProfile
from officers.presentation.serializers import OfficerLoginSerializer

from officers.infrastructure.repositories import (
    OfficerAuthenticationRepository,
)

from officers.application.use_cases import OfficerLoginUseCase

from officers.domain.exceptions import (
    InvalidOfficerCredentialsError,
    OfficerPermissionDeniedError,
)



OFFICER_ACCESS_COOKIE = "officer_access_token"
OFFICER_REFRESH_COOKIE = "officer_refresh_token"


def _officer_details(user, officer_profile):
    return {
        "id": user.id,
        "officer_id": officer_profile.officer_id,
        "name": user.get_full_name(),
        "email": user.email,
        "designation": officer_profile.designation,
        "rto": officer_profile.rto.name,
    }


def _get_officer_from_token(token_class, raw_token):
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

    try:
        officer_profile = user.officer_profile
    except OfficerProfile.DoesNotExist:
        return None

    if (
        not user.is_active
        or user.is_superuser
        or officer_profile.status != "active"
    ):
        return None

    return user, officer_profile


def _set_officer_access_cookie(response, access_token):
    response.set_cookie(
        key=OFFICER_ACCESS_COOKIE,
        value=str(access_token),
        httponly=True,
        secure=settings.OFFICER_COOKIE_SECURE,
        samesite="Lax",
        max_age=15 * 60,
    )


def _set_officer_refresh_cookie(response, refresh_token):
    response.set_cookie(
        key=OFFICER_REFRESH_COOKIE,
        value=str(refresh_token),
        httponly=True,
        secure=settings.OFFICER_COOKIE_SECURE,
        samesite="Lax",
        max_age=7 * 24 * 60 * 60,
    )


def _clear_officer_cookies(response):
    response.delete_cookie(OFFICER_ACCESS_COOKIE, samesite="Lax")
    response.delete_cookie(OFFICER_REFRESH_COOKIE, samesite="Lax")


class OfficerLoginView(APIView):

    authentication_classes = []
    permission_classes = []

    @method_decorator(csrf_protect)
    def post(self, request):

        serializer = OfficerLoginSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        repository = OfficerAuthenticationRepository()

        use_case = OfficerLoginUseCase(repository)

        try:

            user, officer_profile = use_case.execute(
                username=serializer.validated_data["username"],
                password=serializer.validated_data["password"]
            )

        except InvalidOfficerCredentialsError as e:

            return Response(
                {"message": str(e)},
                status=status.HTTP_401_UNAUTHORIZED
            )

        except OfficerPermissionDeniedError as e:

            return Response(
                {"message": str(e)},
                status=status.HTTP_403_FORBIDDEN
            )

        refresh = RefreshToken.for_user(user)
        access = refresh.access_token

        response = Response(
            {
                "message": "Officer login successful.",
                "officer": _officer_details(user, officer_profile),
            },
            status=status.HTTP_200_OK
        )

        _set_officer_access_cookie(response, access)
        _set_officer_refresh_cookie(response, refresh)

        return response


class OfficerSessionView(APIView):

    authentication_classes = []
    permission_classes = []

    def get(self, request):
        access_token = request.COOKIES.get(OFFICER_ACCESS_COOKIE)
        officer = _get_officer_from_token(AccessToken, access_token)
        refreshed_access_token = None

        if officer is None:
            refresh_token = request.COOKIES.get(OFFICER_REFRESH_COOKIE)
            officer = _get_officer_from_token(RefreshToken, refresh_token)
            if officer is not None:
                refreshed_access_token = RefreshToken(refresh_token).access_token

        if officer is None:
            response = Response(
                {"message": "Officer authentication is required."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            _clear_officer_cookies(response)
            return response

        user, officer_profile = officer
        response = Response(
            {"officer": _officer_details(user, officer_profile)},
            status=status.HTTP_200_OK,
        )

        if refreshed_access_token is not None:
            _set_officer_access_cookie(response, refreshed_access_token)

        return response


class OfficerLogoutView(APIView):

    authentication_classes = []
    permission_classes = []

    @method_decorator(csrf_protect)
    def post(self, request):
        refresh_token = request.COOKIES.get(OFFICER_REFRESH_COOKIE)

        if refresh_token:
            try:
                RefreshToken(refresh_token).blacklist()
            except TokenError:
                pass
            except DatabaseError:
                return Response(
                    {"message": "Logout could not be completed. Please try again."},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

        response = Response(
            {"message": "Officer logout successful."},
            status=status.HTTP_200_OK,
        )
        _clear_officer_cookies(response)
        return response


@ensure_csrf_cookie
def officer_csrf_cookie(request):
    return JsonResponse({"message": "CSRF cookie set."})