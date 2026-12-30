import json
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import Client
from rest_framework.test import APITestCase
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework_simplejwt.tokens import RefreshToken

from admin_page.models import RTO
from officers.models import OfficerProfile


class OfficerAuthenticationTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.officer_user = user_model.objects.create_user(
            username="officer01",
            email="officer@example.com",
            phone_no="9876543210",
            password="test-password",
            first_name="Rajesh",
            last_name="Nair",
        )
        self.rto = RTO.objects.create(
            rto_code="KL-07",
            name="Thrissur",
            office_place="Thrissur",
            district="Thrissur",
            office_address="MVD Office",
            pincode="680001",
        )
        self.officer_profile = OfficerProfile.objects.create(
            user=self.officer_user,
            officer_id="OFF001",
            designation="Motor Vehicle Inspector",
            rto=self.rto,
            station="Thrissur",
            status="active",
        )

    def test_login_returns_officer_profile_and_httponly_cookies(self):
        response = self.client.post(
            "/api/officer/auth/login/",
            {"username": "officer01", "password": "test-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["officer"]["officer_id"], "OFF001")
        self.assertEqual(response.data["officer"]["rto"], "Thrissur")
        self.assertNotIn("access_token", response.data)
        self.assertNotIn("refresh_token", response.data)
        self.assertTrue(response.cookies["officer_access_token"]["httponly"])
        self.assertTrue(response.cookies["officer_refresh_token"]["httponly"])
        self.assertTrue(response.cookies["officer_access_token"]["secure"])
        self.assertTrue(response.cookies["officer_refresh_token"]["secure"])
        self.assertNotIn("admin_access_token", response.cookies)
        self.assertNotIn("access_token", response.cookies)

    def test_invalid_password_does_not_issue_cookies(self):
        response = self.client.post(
            "/api/officer/auth/login/",
            {"username": "officer01", "password": "wrong-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 401)
        self.assertNotIn("officer_access_token", response.cookies)
        self.assertNotIn("officer_refresh_token", response.cookies)

    def test_login_requires_csrf_token(self):
        client = Client(enforce_csrf_checks=True)

        response = client.post(
            "/api/officer/auth/login/",
            json.dumps({"username": "officer01", "password": "test-password"}),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 403)

    def test_csrf_cookie_allows_login_validation_to_run(self):
        client = Client(enforce_csrf_checks=True)
        csrf_response = client.get("/api/officer/auth/csrf/")
        csrf_token = csrf_response.cookies["csrftoken"].value

        response = client.post(
            "/api/officer/auth/login/",
            json.dumps({"username": "", "password": ""}),
            content_type="application/json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(response.status_code, 400)

    def test_logout_requires_csrf_token(self):
        client = Client(enforce_csrf_checks=True)

        response = client.post("/api/officer/auth/logout/")

        self.assertEqual(response.status_code, 403)

    def test_valid_officer_session_is_restored_from_access_cookie(self):
        refresh = RefreshToken.for_user(self.officer_user)
        self.client.cookies["officer_access_token"] = str(refresh.access_token)

        response = self.client.get("/api/officer/auth/session/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["officer"]["id"], self.officer_user.id)

    def test_expired_access_is_renewed_from_refresh_cookie(self):
        refresh = RefreshToken.for_user(self.officer_user)
        expired_access = refresh.access_token
        expired_access.set_exp(lifetime=timedelta(seconds=-1))
        self.client.cookies["officer_access_token"] = str(expired_access)
        self.client.cookies["officer_refresh_token"] = str(refresh)

        response = self.client.get("/api/officer/auth/session/")

        self.assertEqual(response.status_code, 200)
        self.assertIn("officer_access_token", response.cookies)

    def test_suspended_officer_cannot_restore_session(self):
        self.officer_profile.status = "suspended"
        self.officer_profile.save(update_fields=["status"])
        refresh = RefreshToken.for_user(self.officer_user)
        self.client.cookies["officer_access_token"] = str(refresh.access_token)
        self.client.cookies["officer_refresh_token"] = str(refresh)

        response = self.client.get("/api/officer/auth/session/")

        self.assertEqual(response.status_code, 401)

    def test_staff_officer_can_use_login_and_session(self):
        self.officer_user.is_staff = True
        self.officer_user.save(update_fields=["is_staff"])

        login_response = self.client.post(
            "/api/officer/auth/login/",
            {"username": "officer01", "password": "test-password"},
            format="json",
        )
        refresh = RefreshToken.for_user(self.officer_user)
        self.client.cookies["officer_access_token"] = str(refresh.access_token)
        self.client.cookies["officer_refresh_token"] = str(refresh)
        session_response = self.client.get("/api/officer/auth/session/")

        self.assertEqual(login_response.status_code, 200)
        self.assertEqual(session_response.status_code, 200)

    def test_superuser_cannot_use_officer_login_or_session(self):
        self.officer_user.is_superuser = True
        self.officer_user.save(update_fields=["is_superuser"])

        login_response = self.client.post(
            "/api/officer/auth/login/",
            {"username": "officer01", "password": "test-password"},
            format="json",
        )
        refresh = RefreshToken.for_user(self.officer_user)
        self.client.cookies["officer_access_token"] = str(refresh.access_token)
        self.client.cookies["officer_refresh_token"] = str(refresh)
        session_response = self.client.get("/api/officer/auth/session/")

        self.assertEqual(login_response.status_code, 403)
        self.assertEqual(session_response.status_code, 401)

    def test_missing_officer_profile_cannot_login(self):
        self.officer_profile.delete()

        response = self.client.post(
            "/api/officer/auth/login/",
            {"username": "officer01", "password": "test-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_inactive_officer_profile_cannot_login(self):
        self.officer_profile.status = "inactive"
        self.officer_profile.save(update_fields=["status"])

        response = self.client.post(
            "/api/officer/auth/login/",
            {"username": "officer01", "password": "test-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_inactive_account_with_valid_password_is_rejected(self):
        self.officer_user.is_active = False
        self.officer_user.save(update_fields=["is_active"])

        response = self.client.post(
            "/api/officer/auth/login/",
            {"username": "officer01", "password": "test-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 401)

    def test_expired_refresh_token_is_rejected(self):
        refresh = RefreshToken.for_user(self.officer_user)
        refresh.set_exp(lifetime=timedelta(seconds=-1))
        self.client.cookies["officer_access_token"] = "invalid-access-token"
        self.client.cookies["officer_refresh_token"] = str(refresh)

        response = self.client.get("/api/officer/auth/session/")

        self.assertEqual(response.status_code, 401)

    def test_blacklisted_refresh_token_is_rejected(self):
        refresh = RefreshToken.for_user(self.officer_user)
        refresh.blacklist()
        self.client.cookies["officer_access_token"] = "invalid-access-token"
        self.client.cookies["officer_refresh_token"] = str(refresh)

        response = self.client.get("/api/officer/auth/session/")

        self.assertEqual(response.status_code, 401)

    def test_shared_citizen_or_admin_cookies_do_not_authenticate_officer(self):
        refresh = RefreshToken.for_user(self.officer_user)
        self.client.cookies["access_token"] = str(refresh.access_token)
        self.client.cookies["refresh_token"] = str(refresh)

        response = self.client.get("/api/officer/auth/session/")

        self.assertEqual(response.status_code, 401)

    def test_logout_blacklists_refresh_token_and_clears_cookies(self):
        refresh = RefreshToken.for_user(self.officer_user)
        self.client.cookies["officer_access_token"] = str(refresh.access_token)
        self.client.cookies["officer_refresh_token"] = str(refresh)

        response = self.client.post("/api/officer/auth/logout/")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(
            BlacklistedToken.objects.filter(token__jti=refresh["jti"]).exists()
        )
        self.assertEqual(response.cookies["officer_access_token"].value, "")
        self.assertEqual(response.cookies["officer_refresh_token"].value, "")
