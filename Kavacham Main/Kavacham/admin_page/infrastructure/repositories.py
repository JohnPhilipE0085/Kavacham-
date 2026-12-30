
from django.contrib.auth import get_user_model, authenticate


class AdminAuthenticationRepository:

    def authenticate_admin(self, username, password):
        return authenticate(
            username=username,
            password=password
        )


class AdminProfileRepository:

    def get_admin_profile(self, user_id):
        User = get_user_model()

        return User.objects.filter(
            id=user_id,
            is_active=True,
            is_staff=True
        ).first()


class AdminUserManagementRepository:

    def get_citizens(self):
        User = get_user_model()

        return User.objects.filter(
            is_staff=False,
            is_superuser=False,
        ).only(
            "id",
            "username",
            "email",
            "phone_no",
            "is_active",
        ).order_by("id")

    def get_officers(self):
        from officers.models import OfficerProfile

        return OfficerProfile.objects.filter(
            user__is_superuser=False,
        ).select_related(
            "user",
            "rto",
        ).only(
            "user_id",
            "user__username",
            "user__email",
            "user__phone_no",
            "user__is_active",
            "officer_id",
            "designation",
            "rto__name",
            "station",
            "status",
        ).order_by("user_id")

    def get_user(self, user_id):
        User = get_user_model()

        return User.objects.filter(
            id=user_id,
            is_superuser=False,
            is_staff=False
        ).first()

    def get_officer(self, user_id):
        from officers.models import OfficerProfile

        return OfficerProfile.objects.select_related(
            "user"
        ).filter(
            user_id=user_id,
            user__is_superuser=False
        ).first()

    def update_account_status(self, user, is_active):
        user.is_active = is_active
        user.save(update_fields=["is_active"])

        return user


