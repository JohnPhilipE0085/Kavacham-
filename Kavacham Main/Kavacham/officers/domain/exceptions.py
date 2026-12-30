class OfficerAuthenticationError(Exception):
    pass


class InvalidOfficerCredentialsError(OfficerAuthenticationError):
    pass


class OfficerPermissionDeniedError(OfficerAuthenticationError):
    pass