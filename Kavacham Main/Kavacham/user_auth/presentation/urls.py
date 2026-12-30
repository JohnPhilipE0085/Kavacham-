from django.urls import path
from .views import LoginView,GoogleLoginView,Logout,SignUp,SendOTPView,VerifyOTPView,SignupView,SendPasswordResetOTPView,VerifyPasswordResetOTPView,ResetPasswordView,CitizenProfileView

urlpatterns=[

    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/google-login/", GoogleLoginView.as_view(), name="google-login"),
    path("auth/logout/", Logout.as_view(), name="logout"),

    path("auth/send-otp/", SendOTPView.as_view(), name="send-otp"),
    path("auth/verify-otp/", VerifyOTPView.as_view(), name="verify-otp"),
    path("auth/signup/", SignupView.as_view(), name="signup"),

    path("auth/forgot-password/send-otp/",SendPasswordResetOTPView.as_view(),name="forgot-password-send-otp"),
    path("auth/forgot-password/verify-otp/",VerifyPasswordResetOTPView.as_view(),name="forgot-password-verify-otp"),
    path("auth/forgot-password/reset/",ResetPasswordView.as_view(),name="forgot-password-reset"),


    path("profile/",CitizenProfileView.as_view(),name="citizen-profile"),
]
