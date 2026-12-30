
from rest_framework_simplejwt.authentication import JWTAuthentication


class AdminCookieJWTAuthentication(JWTAuthentication):

    def authenticate(self, request):
        raw_token = request.COOKIES.get("admin_access_token")

        if not raw_token:
            return None

        validated_token = self.get_validated_token(raw_token)
        user = self.get_user(validated_token)

        if not user.is_active or not user.is_staff:
            return None

        return user, validated_token
