from django.contrib.auth import get_user_model
from django.test import Client
from rest_framework.test import APITestCase
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from admin_page.models import RTO
from officers.models import OfficerProfile


class AdminSessionViewTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.admin = user_model.objects.create_user(
            username="superadmin",
            email="superadmin@example.com",
            phone_no="9876543210",
            password="test-password",
            is_staff=True,
        )
        self.url = "/api/admin/auth/session/"

    def test_login_sets_isolated_httponly_admin_cookies(self):
        response = self.client.post(
            "/api/admin/auth/login/",
            {"username": "superadmin", "password": "test-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.cookies["admin_access_token"]["httponly"])
        self.assertTrue(response.cookies["admin_refresh_token"]["httponly"])
        self.assertNotIn("access_token", response.cookies)
        self.assertNotIn("refresh_token", response.cookies)

    def test_valid_access_cookie_restores_admin_session(self):
        refresh = RefreshToken.for_user(self.admin)
        self.client.cookies["admin_access_token"] = str(refresh.access_token)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["id"], self.admin.id)
        self.assertEqual(response.data["user"]["username"], "superadmin")

    def test_expired_access_can_be_restored_from_refresh_cookie(self):
        refresh = RefreshToken.for_user(self.admin)
        self.client.cookies["admin_access_token"] = "invalid-access-token"
        self.client.cookies["admin_refresh_token"] = str(refresh)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertIn("admin_access_token", response.cookies)

    def test_non_staff_user_cannot_restore_admin_session(self):
        user_model = get_user_model()
        citizen = user_model.objects.create_user(
            username="citizen",
            email="citizen@example.com",
            phone_no="9876543211",
            password="test-password",
        )
        refresh = RefreshToken.for_user(citizen)
        self.client.cookies["admin_access_token"] = str(refresh.access_token)
        self.client.cookies["admin_refresh_token"] = str(refresh)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 401)

    def test_missing_cookies_are_unauthorized(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 401)

    def test_logout_blacklists_admin_refresh_and_clears_only_admin_cookies(self):
        refresh = RefreshToken.for_user(self.admin)
        self.client.cookies["admin_access_token"] = str(refresh.access_token)
        self.client.cookies["admin_refresh_token"] = str(refresh)
        self.client.cookies["access_token"] = "citizen-access-cookie"
        self.client.cookies["refresh_token"] = "citizen-refresh-cookie"

        response = self.client.post("/api/admin/auth/logout/")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(
            BlacklistedToken.objects.filter(token__jti=refresh["jti"]).exists()
        )
        self.assertEqual(response.cookies["admin_access_token"].value, "")
        self.assertEqual(response.cookies["admin_refresh_token"].value, "")
        self.assertNotIn("access_token", response.cookies)
        self.assertNotIn("refresh_token", response.cookies)

    def test_admin_logout_requires_csrf_token(self):
        client = Client(enforce_csrf_checks=True, HTTP_HOST="localhost")

        response = client.post("/api/admin/auth/logout/")

        self.assertEqual(response.status_code, 403)


class AdminProfileViewTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.admin = user_model.objects.create_user(
            username="profile-admin",
            email="profile-admin@example.com",
            phone_no="",
            password="test-password",
            is_staff=True,
        )
        self.client.cookies["admin_access_token"] = str(
            AccessToken.for_user(self.admin)
        )

    def test_profile_accepts_blank_optional_name_and_phone(self):
        response = self.client.get("/api/admin/profile/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["full_name"], "profile-admin")
        self.assertEqual(response.data["phone_no"], "")


class AdminCitizenListViewTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.admin = user_model.objects.create_user(
            username="citizen-list-admin",
            email="citizen-list-admin@example.com",
            phone_no="9876543220",
            password="test-password",
            is_staff=True,
        )
        self.client.cookies["admin_access_token"] = str(
            AccessToken.for_user(self.admin)
        )

    def create_user(
        self,
        username,
        email,
        phone_no,
        *,
        is_staff=False,
        is_superuser=False,
        is_active=True,
    ):
        return get_user_model().objects.create_user(
            username=username,
            email=email,
            phone_no=phone_no,
            password="test-password",
            is_staff=is_staff,
            is_superuser=is_superuser,
            is_active=is_active,
        )

    def test_list_returns_only_citizens_and_requested_fields(self):
        citizen = self.create_user(
            "listed-citizen",
            "listed-citizen@example.com",
            "9876543221",
            is_active=False,
        )
        self.create_user(
            "listed-officer",
            "listed-officer@example.com",
            "9876543222",
            is_staff=True,
        )
        self.create_user(
            "listed-superuser",
            "listed-superuser@example.com",
            "9876543223",
            is_staff=True,
            is_superuser=True,
        )

        response = self.client.get("/api/admin/citizens/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(
            response.data["results"],
            [
                {
                    "id": citizen.id,
                    "username": "listed-citizen",
                    "email": "listed-citizen@example.com",
                    "phone_no": "9876543221",
                    "is_active": False,
                }
            ],
        )
        self.assertEqual(
            set(response.data["results"][0]),
            {"id", "username", "email", "phone_no", "is_active"},
        )

    def test_list_requires_admin_authentication(self):
        self.client.cookies.pop("admin_access_token")

        response = self.client.get("/api/admin/citizens/")

        self.assertEqual(response.status_code, 401)

    def test_list_rejects_authenticated_citizen(self):
        citizen = self.create_user(
            "unauthorized-citizen",
            "unauthorized-citizen@example.com",
            "9876543224",
        )
        self.client.cookies["admin_access_token"] = str(
            AccessToken.for_user(citizen)
        )

        response = self.client.get("/api/admin/citizens/")

        self.assertEqual(response.status_code, 401)

    def test_list_is_paginated_at_fifty_accounts(self):
        users = [
            get_user_model()(
                username=f"citizen-{index}",
                email=f"citizen-{index}@example.com",
                phone_no=f"98765{index:05d}",
                password="!",
            )
            for index in range(51)
        ]
        get_user_model().objects.bulk_create(users)

        first_page = self.client.get("/api/admin/citizens/")
        second_page = self.client.get("/api/admin/citizens/?page=2")

        self.assertEqual(first_page.status_code, 200)
        self.assertEqual(first_page.data["count"], 51)
        self.assertEqual(len(first_page.data["results"]), 50)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(second_page.status_code, 200)
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertIsNone(second_page.data["next"])


class AdminOfficerListViewTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.admin = user_model.objects.create_user(
            username="officer-list-admin",
            email="officer-list-admin@example.com",
            phone_no="9876543230",
            password="test-password",
            is_staff=True,
        )
        self.client.cookies["admin_access_token"] = str(
            AccessToken.for_user(self.admin)
        )
        self.rto = RTO.objects.create(
            rto_code="KL-01",
            name="Thiruvananthapuram",
            office_place="Thiruvananthapuram",
            district="Thiruvananthapuram",
            office_address="RTO office",
            pincode="695001",
        )

    def create_officer(
        self,
        username,
        email,
        phone_no,
        officer_id,
        *,
        is_active=True,
        is_superuser=False,
        status="active",
    ):
        user = get_user_model().objects.create_user(
            username=username,
            email=email,
            phone_no=phone_no,
            password="test-password",
            is_staff=True,
            is_superuser=is_superuser,
            is_active=is_active,
        )
        return OfficerProfile.objects.create(
            user=user,
            officer_id=officer_id,
            designation="Motor Vehicle Inspector",
            rto=self.rto,
            station="Central Station",
            status=status,
        )

    def test_list_returns_officer_profiles_and_only_requested_fields(self):
        officer = self.create_officer(
            "listed-officer",
            "listed-officer@example.com",
            "9876543231",
            "OFF-001",
            is_active=False,
            status="suspended",
        )
        self.create_officer(
            "listed-superuser",
            "listed-superuser@example.com",
            "9876543232",
            "OFF-002",
            is_superuser=True,
        )
        get_user_model().objects.create_user(
            username="not-an-officer",
            email="not-an-officer@example.com",
            phone_no="9876543233",
            password="test-password",
        )

        response = self.client.get("/api/admin/officers/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(
            response.data["results"],
            [
                {
                    "user_id": officer.user_id,
                    "username": "listed-officer",
                    "email": "listed-officer@example.com",
                    "phone_no": "9876543231",
                    "is_active": False,
                    "officer_id": "OFF-001",
                    "designation": "Motor Vehicle Inspector",
                    "rto": "Thiruvananthapuram",
                    "station": "Central Station",
                    "officer_status": "suspended",
                }
            ],
        )

    def test_list_requires_admin_authentication(self):
        self.client.cookies.pop("admin_access_token")

        response = self.client.get("/api/admin/officers/")

        self.assertEqual(response.status_code, 401)

    def test_list_rejects_authenticated_citizen(self):
        citizen = get_user_model().objects.create_user(
            username="unauthorized-officer-list-citizen",
            email="unauthorized-officer-list-citizen@example.com",
            phone_no="9876543234",
            password="test-password",
        )
        self.client.cookies["admin_access_token"] = str(
            AccessToken.for_user(citizen)
        )

        response = self.client.get("/api/admin/officers/")

        self.assertEqual(response.status_code, 401)

    def test_list_is_paginated_at_fifty_accounts(self):
        user_model = get_user_model()
        users = [
            user_model(
                username=f"officer-{index}",
                email=f"officer-{index}@example.com",
                phone_no=f"98766{index:05d}",
                password="!",
                is_staff=True,
            )
            for index in range(51)
        ]
        user_model.objects.bulk_create(users)
        OfficerProfile.objects.bulk_create(
            [
                OfficerProfile(
                    user_id=user.id,
                    officer_id=f"OFF-{index:03d}",
                    designation="Inspector",
                    rto=self.rto,
                    station="Central Station",
                )
                for index, user in enumerate(users)
            ]
        )

        first_page = self.client.get("/api/admin/officers/")
        second_page = self.client.get("/api/admin/officers/?page=2")

        self.assertEqual(first_page.status_code, 200)
        self.assertEqual(first_page.data["count"], 51)
        self.assertEqual(len(first_page.data["results"]), 50)
        self.assertIsNotNone(first_page.data["next"])
        self.assertEqual(second_page.status_code, 200)
        self.assertEqual(len(second_page.data["results"]), 1)
        self.assertIsNone(second_page.data["next"])
