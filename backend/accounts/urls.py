from django.urls import path

from accounts.views import (
    AccountView,
    LoginView,
    LogoutView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    ProfilePhotoView,
    ProfileView,
    RegisterView,
    ResendVerificationView,
    SessionView,
    VerifyEmailView,
)

app_name = 'accounts'

urlpatterns = [
    path('auth/session/', SessionView.as_view(), name='session'),
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),
    path('auth/verify-email/', VerifyEmailView.as_view(), name='verify-email'),
    path('auth/resend-verification/', ResendVerificationView.as_view(), name='resend-verification'),
    path('auth/password-reset/', PasswordResetRequestView.as_view(), name='password-reset'),
    path('auth/password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password-reset-confirm'),
    path('account/', AccountView.as_view(), name='account'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('profile/photo/', ProfilePhotoView.as_view(), name='profile-photo'),
]
