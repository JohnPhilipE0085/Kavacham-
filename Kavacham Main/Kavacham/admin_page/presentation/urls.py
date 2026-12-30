
from django.urls import path

from admin_page.presentation.views import (
    AdminLoginView,
    AdminLogoutView,
    AdminSessionView,
    AdminProfileView,
    AdminCitizenListView,
    AdminOfficerListView,
    AdminAccountStatusView,
    admin_csrf_cookie,
)


urlpatterns = [
    # Admin authentication
    path("auth/csrf/", admin_csrf_cookie, name="admin-csrf"),
    path("auth/login/", AdminLoginView.as_view(), name="admin-login"),
    path("auth/session/", AdminSessionView.as_view(), name="admin-session"),
    path("auth/logout/", AdminLogoutView.as_view(), name="admin-logout"),

    # Admin profile
    path("profile/", AdminProfileView.as_view(), name="admin-profile"),

    # Citizen block / unblock
    path("citizens/", AdminCitizenListView.as_view(), name="admin-citizen-list"),
    path("citizens/<int:user_id>/block/",AdminAccountStatusView.as_view(),{"account_type": "citizen", "action": "block"},name="admin-block-citizen",),
    path("citizens/<int:user_id>/unblock/",AdminAccountStatusView.as_view(),{"account_type": "citizen", "action": "unblock"},name="admin-unblock-citizen",),

    
    path("officers/<int:user_id>/block/",AdminAccountStatusView.as_view(),{"account_type": "officer", "action": "block"},name="admin-block-officer",),
    path("officers/<int:user_id>/unblock/",AdminAccountStatusView.as_view(),{"account_type": "officer", "action": "unblock"},name="admin-unblock-officer",),
    path("officers/", AdminOfficerListView.as_view(), name="admin-officer-list"),
]
