class UserNotFoundError(Exception):
    pass


class InvalidOTPError(Exception):
    pass


class OTPExpiredError(Exception):
    pass


class OTPAttemptLimitError(Exception):
    pass


class InvalidSignupTokenError(Exception):
    pass


class SignupTokenExpiredError(Exception):
    pass


class SignupTokenAlreadyUsedError(Exception):
    pass


class OTPNotVerifiedError(Exception):
    pass


class UserAlreadyRegisteredError(Exception):
    pass

class UnregisteredVehicleOwnerError(Exception):
    pass


class PasswordResetError(Exception):
    pass


class PasswordResetOTPExpiredError(PasswordResetError):
    pass


class InvalidPasswordResetOTPError(PasswordResetError):
    pass


class PasswordResetAttemptLimitError(PasswordResetError):
    pass


class PasswordResetNotVerifiedError(PasswordResetError):
    pass


class InvalidPasswordResetTokenError(PasswordResetError):
    pass


class PasswordResetTokenExpiredError(PasswordResetError):
    pass


class PasswordResetTokenAlreadyUsedError(PasswordResetError):
    pass