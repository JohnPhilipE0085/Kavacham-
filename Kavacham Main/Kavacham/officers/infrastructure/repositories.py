
from django.contrib.auth import authenticate
from officers.models import OfficerProfile
from django.contrib.auth import get_user_model



class OfficerAuthenticationRepository:

    def authenticate_officer(self, username, password):
        return authenticate(
            username=username,
            password=password
        )

    def get_officer_profile(self, user):
        return OfficerProfile.objects.filter(user=user).first()


