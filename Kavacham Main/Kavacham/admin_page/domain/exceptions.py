class AdminAuthenticationError(Exception):
    pass


class InvalidAdminCredentialsError(AdminAuthenticationError):
    pass


class AdminPermissionDeniedError(AdminAuthenticationError):
    pass