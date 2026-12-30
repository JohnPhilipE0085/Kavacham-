from admin_page.domain.exceptions import (
    InvalidAdminCredentialsError,
    AdminPermissionDeniedError,
)


class AdminLoginUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self, username, password):

        user = self.repository.authenticate_admin(
            username=username,
            password=password
        )

        if user is None:
            raise InvalidAdminCredentialsError(
                "Invalid username or password."
            )

        if not user.is_active or not user.is_staff:
            raise AdminPermissionDeniedError(
                "You do not have permission to access the admin panel."
            )

        return user


class GetAdminProfileUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self, user_id):

        user = self.repository.get_admin_profile(user_id)

        if user is None:
            return None

        role = "Super Admin" if user.is_superuser else "MVD Admin"

        return {
            "id": user.id,
            "admin_id": user.username,
            "full_name": user.get_full_name().strip() or user.username or "",
            "email": user.email,
            "phone_no": user.phone_no,
            "role": role,
        }


class AdminUserManagementUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self, user_id, account_type, action):

        if account_type == "citizen":
            user = self.repository.get_user(user_id)

        elif account_type == "officer":
            officer = self.repository.get_officer(user_id)
            user = officer.user if officer else None

        else:
            raise ValueError("Invalid account type.")

        if user is None:
            raise ValueError("Account not found.")

        if action == "block":
            is_active = False

        elif action == "unblock":
            is_active = True

        else:
            raise ValueError("Invalid account action.")

        if user.is_active == is_active:
            return {
                "message": f"Account is already {'active' if is_active else 'blocked'}.",
                "user_id": user.id,
                "is_active": user.is_active,
            }

        self.repository.update_account_status(user, is_active)

        return {
            "message": f"Account successfully {'unblocked' if is_active else 'blocked'}.",
            "user_id": user.id,
            "is_active": user.is_active,
        }


class ListAdminCitizensUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self):
        return self.repository.get_citizens()


class ListAdminOfficersUseCase:

    def __init__(self, repository):
        self.repository = repository

    def execute(self):
        return self.repository.get_officers()