from django.urls import path

from officers.presentation.views import (
    OfficerLoginView,
    OfficerLogoutView,
    OfficerSessionView,
    officer_csrf_cookie,
)


urlpatterns = [
    path("auth/csrf/", officer_csrf_cookie, name="officer-csrf"),
    path("auth/login/", OfficerLoginView.as_view(), name="officer-login"),
    path("auth/session/", OfficerSessionView.as_view(), name="officer-session"),
    path("auth/logout/", OfficerLogoutView.as_view(), name="officer-logout"),
]