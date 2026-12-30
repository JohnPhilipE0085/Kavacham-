import secrets
from datetime import timedelta

from django.utils import timezone
from django.db import transaction
from django.contrib.auth.hashers import (
    make_password,
    check_password,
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


from user_auth.domain.exceptions import (
    PasswordResetOTPExpiredError,
    InvalidPasswordResetOTPError,
    PasswordResetAttemptLimitError,
    PasswordResetNotVerifiedError,
    InvalidPasswordResetTokenError,
    PasswordResetTokenExpiredError,
    PasswordResetTokenAlreadyUsedError,
)


class LoginCase:
    def __init__(self,auth_repository):
        self.auth_repository=auth_repository

    def execute(self,username:str,password:str):
        user=self.auth_repository.authenticate(
            username=username,
            password=password
        )
        return user

class GoogleLoginUseCase:

    def __init__(self, google_repository):
        self.google_repository = google_repository

    def execute(self, credential: str):

        user = self.google_repository.authenticate_google(
            token=credential
        )

        return user



class SendOTPUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self, phone_no):

        # 1. Find the preloaded MVD user
        user = self.repository.get_user_by_phone(phone_no)

        if user is None:
            raise UserNotFoundError(
                "No registered vehicle owner found with this phone number."
            )

        # 2. Generate a cryptographically secure 6-digit OTP
        otp = str(secrets.randbelow(900000) + 100000)

        # 3. Hash the OTP before storing it
        otp_hash = make_password(otp)

        # 4. Set OTP expiry to 5 minutes
        expires_at = timezone.now() + timedelta(minutes=5)

        # 5. Save hashed OTP in database
        self.repository.save_otp(
            user=user,
            otp_hash=otp_hash,
            expires_at=expires_at
        )

        # 6. Send actual OTP to registered email
        self.repository.send_otp_email(
            user=user,
            otp=otp
        )

        # 7. Return masked email
        email_parts = user.email.split("@")
        masked_email = (
            email_parts[0][:2]
            + "***@"
            + email_parts[1]
        )

        return {
            "message": "OTP sent successfully.",
            "email": masked_email
        }


class VerifyOTPUseCase:

    MAX_ATTEMPTS = 5

    def __init__(self, repository):
        self.repository = repository

    def execute(self, phone_no, entered_otp):

        # 1. Retrieve OTP record
        otp_record = self.repository.get_otp_record(phone_no)

        if otp_record is None:
            raise InvalidOTPError("OTP not found. Request a new OTP.")

        # 2. Check whether OTP has expired
        if timezone.now() > otp_record.expires_at:
            raise OTPExpiredError("OTP has expired. Request a new OTP.")

        # 3. Check maximum attempts
        if otp_record.attempts >= self.MAX_ATTEMPTS:
            raise OTPAttemptLimitError(
                "Maximum OTP attempts exceeded. Request a new OTP."
            )

        # 4. Increment attempts
        otp_record.attempts += 1

        # 5. Verify entered OTP
        if not check_password(entered_otp, otp_record.otp_hash):
            self.repository.save_otp_record(otp_record)

            raise InvalidOTPError("Invalid OTP.")

        # 6. Generate a secure signup verification token
        signup_token = secrets.token_urlsafe(32)

        # 7. Store hashed token
        otp_record.signup_token_hash = make_password(signup_token)

        # Token valid for 10 minutes
        otp_record.signup_token_expires_at = (
            timezone.now() + timedelta(minutes=10)
        )

        otp_record.verified_at = timezone.now()

        self.repository.save_otp_record(otp_record)

        # 8. Return raw token to frontend
        return {
            "message": "Email verified successfully.",
            "signup_token": signup_token
        }



class SignupUseCase:

    def __init__(self, repository):
        self.repository = repository

    @transaction.atomic
    def execute(
        self,
        phone_no,
        signup_token,
        username,
        password,
        account_number,
        ifsc_code
    ):

        # 1. Retrieve and lock signup record
        otp_record = self.repository.get_signup_record_for_update(
            phone_no
        )

        if otp_record is None:
            raise InvalidSignupTokenError(
                "Invalid signup verification."
            )

        # 2. Check whether OTP was successfully verified
        if otp_record.verified_at is None:
            raise OTPNotVerifiedError(
                "Please verify your email before signing up."
            )

        # 3. Check whether token was already consumed
        if otp_record.consumed_at is not None:
            raise SignupTokenAlreadyUsedError(
                "Signup verification token has already been used."
            )

        # 4. Check token expiry
        if (
            otp_record.signup_token_expires_at is None
            or timezone.now() > otp_record.signup_token_expires_at
        ):
            raise SignupTokenExpiredError(
                "Signup verification has expired. Please verify again."
            )

        # 5. Validate signup token
        if not check_password(
            signup_token,
            otp_record.signup_token_hash
        ):
            raise InvalidSignupTokenError(
                "Invalid signup verification token."
            )

        user = otp_record.user

        # 6. Ensure user has not already completed registration
        if user.has_usable_password() or user.username:
            raise UserAlreadyRegisteredError(
                "This account is already registered."
            )

        # 7. Check username availability
        if self.repository.username_exists(username):
            raise UserAlreadyRegisteredError(
                "This username is already taken."
            )

        # 8. Update existing MVD user
        user.username = username
        user.set_password(password)

        self.repository.save_user(user)

        # 9. Save bank details
        self.repository.save_bank_details(
            user=user,
            account_number=account_number,
            ifsc_code=ifsc_code
        )

        # 10. Mark verification token as consumed
        otp_record.consumed_at = timezone.now()

        self.repository.save_otp_record(otp_record)

        return {
            "message": "Signup completed successfully.",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            }
        }

class SendPasswordResetOTPUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self, email):

        user = self.repository.get_user_by_email(email)

        # Don't allow password reset for users who haven't
        # completed registration and don't have a usable password.
        if not user or not user.has_usable_password():
            return {
                "message": (
                    "If an account exists with this email, "
                    "a password reset OTP will be sent."
                )
            }

        otp = str(secrets.randbelow(900000) + 100000)

        otp_hash = make_password(otp)

        expires_at = timezone.now() + timedelta(minutes=5)

        self.repository.save_otp(
            user,
            otp_hash,
            expires_at
        )

        try:
            self.repository.send_otp_email(user, otp)
        except Exception:
            # Avoid leaving a usable OTP if email delivery fails.
            from user_auth.models import PasswordResetOTP
            PasswordResetOTP.objects.filter(user=user).delete()
            raise

        return {
            "message": (
                "If an account exists with this email, "
                "a password reset OTP will be sent."
            )
        }

class VerifyPasswordResetOTPUseCase:

    def __init__(self, repository):
        self.repository = repository

    @transaction.atomic
    def execute(self, email, otp):

        record = self.repository.get_otp_record_for_update(email)

        if not record:
            raise InvalidPasswordResetOTPError()

        if record.consumed_at:
            raise PasswordResetTokenAlreadyUsedError()

        if record.verified_at:
            raise InvalidPasswordResetOTPError()

        if timezone.now() > record.expires_at:
            raise PasswordResetOTPExpiredError()

        if record.attempts >= 5:
            raise PasswordResetAttemptLimitError()

        record.attempts += 1
        self.repository.save_otp_record(record)

        if not check_password(otp, record.otp_hash):
            raise InvalidPasswordResetOTPError()

        reset_token = secrets.token_urlsafe(32)

        record.verified_at = timezone.now()
        record.reset_token_hash = make_password(reset_token)
        record.reset_token_expires_at = (
            timezone.now() + timedelta(minutes=10)
        )

        self.repository.save_otp_record(record)

        return {
            "message": "OTP verified successfully.",
            "reset_token": reset_token
        }

class ResetPasswordUseCase:

    def __init__(self, repository):
        self.repository = repository

    @transaction.atomic
    def execute(self, email, reset_token, new_password):

        record = self.repository.get_otp_record_for_update(email)

        if not record or not record.reset_token_hash:
            raise InvalidPasswordResetTokenError()

        if record.consumed_at:
            raise PasswordResetTokenAlreadyUsedError()

        if not record.verified_at:
            raise PasswordResetNotVerifiedError()

        if timezone.now() > record.reset_token_expires_at:
            raise PasswordResetTokenExpiredError()

        if not check_password(
            reset_token,
            record.reset_token_hash
        ):
            raise InvalidPasswordResetTokenError()

        user = record.user

        user.set_password(new_password)
        self.repository.save_user(user)

        record.consumed_at = timezone.now()
        self.repository.save_otp_record(record)

        return {
            "message": "Your password has been reset successfully."
        }



class GetCitizenProfileUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self, user_id):

        result = self.repository.get_profile(user_id)

        if result is None:
            return None

        user = result["user"]
        profile = result["profile"]
        bank_details = result["bank_details"]

        account_number = None

        if bank_details and bank_details.account_number:
            account = bank_details.account_number
            account_number = (
                "*" * max(0, len(account) - 4) + account[-4:]
            )

        return {
            "id": user.id,
            "full_name": user.get_full_name(),
            "email": user.email,
            "phone_no": user.phone_no,

            "home_rto": (
                profile.rto.name if profile else None
            ),

            "vehicles": [
                {
                    "id": vehicle.id,
                    "vehicle_no": vehicle.vehicle_no,
                    "vehicle_model": vehicle.vehicle_model,
                    "registered_rto": (
                        profile.rto.name if profile else None
                    ),
                }
                for vehicle in result["vehicles"]
            ],

            "bank_details": {
                "account_number": account_number,
                "ifsc_code": (
                    bank_details.ifsc_code if bank_details else None
                ),
            },
        }
