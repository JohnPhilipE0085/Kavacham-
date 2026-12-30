import logging

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status


from .serializers import LoginSerializer
from user_auth.application.use_cases import LoginCase
from user_auth.infrastructure.repositories import DjangoAuthenticationRepository
from user_auth.domain.exceptions import UnregisteredVehicleOwnerError
from user_auth.infrastructure.repositories import GoogleAuthenticationRepository
from user_auth.presentation.serializers import GoogleLoginSerializer
from user_auth.application.use_cases import GoogleLoginUseCase
from rest_framework_simplejwt.tokens import RefreshToken,TokenError

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response

from user_auth.presentation.serializers import (
    SendOTPSerializer,
    VerifyOTPSerializer,
    SignupSerializer,
)

from rest_framework.permissions import IsAuthenticated

from user_auth.presentation.authentication import CookieJWTAuthentication
from user_auth.presentation.serializers import CitizenProfileSerializer
from user_auth.infrastructure.repositories import CitizenProfileRepository
from user_auth.application.use_cases import GetCitizenProfileUseCase

from user_auth.infrastructure.repositories import SignupRepository

from user_auth.application.use_cases import (
    SendOTPUseCase,
    VerifyOTPUseCase,
    SignupUseCase,
)

from user_auth.domain.exceptions import (
    UserNotFoundError,
    InvalidOTPError,
    OTPExpiredError,
    OTPAttemptLimitError,
    InvalidSignupTokenError,
    SignupTokenExpiredError,
    SignupTokenAlreadyUsedError,
    OTPNotVerifiedError,
    UserAlreadyRegisteredError,
)

logger = logging.getLogger(__name__)


class LoginView(APIView):

    def post(self,request):
        serializer=LoginSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        credentials = serializer.validated_data

        repository=DjangoAuthenticationRepository()

        use_case=LoginCase(repository)

        try:
            user = use_case.execute(
                credentials["username"],
                credentials["password"]
            )

        except UnregisteredVehicleOwnerError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_403_FORBIDDEN
            )

        if user is None:
            return Response({
                "message":"Invalid username or password",
            },status=status.HTTP_401_UNAUTHORIZED)
            
        refresh = RefreshToken.for_user(user)
        access = refresh.access_token
        
        # Create DRF Response object
        response = Response({
            "message": "Login Successful",
            "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            }
        }, status=status.HTTP_200_OK)
        
        # Store access token in HttpOnly cookie
        response.set_cookie(
            key="access_token",
            value=str(access),
            httponly=True,
            secure=False,
            samesite="Lax",
            max_age=15 * 60
        )
        
        # Store refresh token in HttpOnly cookie
        response.set_cookie(
            key="refresh_token",
            value=str(refresh),
            httponly=True,
            secure=False,
            samesite="Lax",
            max_age=7 * 24 * 60 * 60
        )
        
        return response


class GoogleLoginView(APIView):

    def post(self, request):

        serializer = GoogleLoginSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        credential = serializer.validated_data["credential"]

        repository = GoogleAuthenticationRepository()
        use_case = GoogleLoginUseCase(repository)

        try:
            user = use_case.execute(credential)

        except UnregisteredVehicleOwnerError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_403_FORBIDDEN
            )

        except ValueError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        access = refresh.access_token

        # Create DRF Response object
        response = Response({
            "message": "Google authentication successful",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            }
        }, status=status.HTTP_200_OK)

        # Store access token in HttpOnly cookie
        response.set_cookie(
            key="access_token",
            value=str(access),
            httponly=True,
            secure=False,
            samesite="Lax",
            max_age=15 * 60
        )

        # Store refresh token in HttpOnly cookie
        response.set_cookie(
            key="refresh_token",
            value=str(refresh),
            httponly=True,
            secure=False,
            samesite="Lax",
            max_age=7 * 24 * 60 * 60
        )

        return response


class Logout(APIView):
    def post(self,request):
        refresh_token=request.COOKIES.get("refresh_token")

        if refresh_token:
            try:
                token=RefreshToken(refresh_token)
                token.blacklist()
            except TokenError:
                pass

        response=Response({
            "message":"Logout successfully"
        },status=status.HTTP_200_OK)

        response.delete_cookie(
            "access_token",
            samesite="Lax"
        )

        response.delete_cookie(
            "refresh_token",
            samesite="Lax"
        )

        return response 



class SignUp(APIView):
    def post(self,request):
        pass


class SendOTPView(APIView):

    def post(self, request):
        serializer = SendOTPSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        repository = SignupRepository()
        use_case = SendOTPUseCase(repository)

        try:
            result = use_case.execute(
                serializer.validated_data["phone_no"]
            )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except UserNotFoundError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception:
            logger.exception("Signup OTP request failed.")
            return Response(
                {"message": "Unable to send OTP. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )


class VerifyOTPView(APIView):

    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        repository = SignupRepository()
        use_case = VerifyOTPUseCase(repository)

        try:
            result = use_case.execute(
                phone_no=serializer.validated_data["phone_no"],
                entered_otp=serializer.validated_data["otp"]
            )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except InvalidOTPError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except OTPExpiredError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except OTPAttemptLimitError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )


class SignupView(APIView):

    def post(self, request):
        serializer = SignupSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        repository = SignupRepository()
        use_case = SignupUseCase(repository)

        try:
            result = use_case.execute(
                phone_no=serializer.validated_data["phone_no"],
                signup_token=serializer.validated_data["signup_token"],
                username=serializer.validated_data["username"],
                password=serializer.validated_data["password"],
                account_number=serializer.validated_data["account_number"],
                ifsc_code=serializer.validated_data["ifsc_code"]
            )

            return Response(
                result,
                status=status.HTTP_201_CREATED
            )

        except InvalidSignupTokenError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except SignupTokenExpiredError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except SignupTokenAlreadyUsedError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except OTPNotVerifiedError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except UserAlreadyRegisteredError as e:
            return Response(
                {"message": str(e)},
                status=status.HTTP_409_CONFLICT
            )
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from user_auth.infrastructure.repositories import PasswordResetRepository

from user_auth.application.use_cases import (
    SendPasswordResetOTPUseCase,
    VerifyPasswordResetOTPUseCase,
    ResetPasswordUseCase,
)

from user_auth.presentation.serializers import (
    SendPasswordResetOTPSerializer,
    VerifyPasswordResetOTPSerializer,
    ResetPasswordSerializer,
)

from user_auth.domain.exceptions import (
    PasswordResetOTPExpiredError,
    InvalidPasswordResetOTPError,
    PasswordResetAttemptLimitError,
    PasswordResetNotVerifiedError,
    InvalidPasswordResetTokenError,
    PasswordResetTokenExpiredError,
    PasswordResetTokenAlreadyUsedError,
)


class SendPasswordResetOTPView(APIView):

    def post(self, request):

        serializer = SendPasswordResetOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        repository = PasswordResetRepository()

        use_case = SendPasswordResetOTPUseCase(repository)

        try:
            result = use_case.execute(
                serializer.validated_data["email"]
            )

            return Response(result, status=status.HTTP_200_OK)

        except Exception:
            return Response(
                {"message": "Unable to send OTP. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class VerifyPasswordResetOTPView(APIView):

    def post(self, request):

        serializer = VerifyPasswordResetOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        repository = PasswordResetRepository()

        use_case = VerifyPasswordResetOTPUseCase(repository)

        try:
            result = use_case.execute(
                email=serializer.validated_data["email"],
                otp=serializer.validated_data["otp"]
            )

            return Response(result, status=status.HTTP_200_OK)

        except PasswordResetOTPExpiredError:
            return Response(
                {"message": "OTP has expired. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        except PasswordResetAttemptLimitError:
            return Response(
                {"message": "Maximum OTP attempts reached."},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        except PasswordResetTokenAlreadyUsedError:
            return Response(
                {"message": "This OTP has already been used."},
                status=status.HTTP_400_BAD_REQUEST
            )

        except InvalidPasswordResetOTPError:
            return Response(
                {"message": "Invalid OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )


class ResetPasswordView(APIView):

    def post(self, request):

        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        repository = PasswordResetRepository()

        use_case = ResetPasswordUseCase(repository)

        try:
            result = use_case.execute(
                email=serializer.validated_data["email"],
                reset_token=serializer.validated_data["reset_token"],
                new_password=serializer.validated_data["new_password"]
            )

            return Response(result, status=status.HTTP_200_OK)

        except PasswordResetNotVerifiedError:
            return Response(
                {"message": "Please verify your OTP first."},
                status=status.HTTP_400_BAD_REQUEST
            )

        except PasswordResetTokenExpiredError:
            return Response(
                {"message": "Reset token expired. Please verify a new OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        except PasswordResetTokenAlreadyUsedError:
            return Response(
                {"message": "This reset token has already been used."},
                status=status.HTTP_400_BAD_REQUEST
            )

        except InvalidPasswordResetTokenError:
            return Response(
                {"message": "Invalid reset token."},
                status=status.HTTP_400_BAD_REQUEST
            )


class CitizenProfileView(APIView):

    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):

        repository = CitizenProfileRepository()
        use_case = GetCitizenProfileUseCase(repository)

        result = use_case.execute(request.user.id)

        if result is None:
            return Response(
                {"message": "Citizen profile not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = CitizenProfileSerializer(data=result)
        serializer.is_valid(raise_exception=True)

        return Response(
            serializer.validated_data,
            status=status.HTTP_200_OK
        )
