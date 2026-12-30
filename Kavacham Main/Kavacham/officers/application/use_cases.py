from officers.domain.exceptions import (
    InvalidOfficerCredentialsError,
    OfficerPermissionDeniedError,
)


class OfficerLoginUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self, username, password):

        user = self.repository.authenticate_officer(
            username=username,
            password=password
        )

        if user is None:
            raise InvalidOfficerCredentialsError(
                "Invalid username or password."
            )

        if user.is_superuser:
            raise OfficerPermissionDeniedError(
                "This account is not authorized for officer access."
            )

        officer_profile = self.repository.get_officer_profile(user)

        if officer_profile is None:
            raise OfficerPermissionDeniedError(
                "This account is not registered as an officer."
            )

        if not user.is_active or officer_profile.status != "active":
            raise OfficerPermissionDeniedError(
                "Your officer account is inactive or suspended."
            )

        return user, officer_profile
