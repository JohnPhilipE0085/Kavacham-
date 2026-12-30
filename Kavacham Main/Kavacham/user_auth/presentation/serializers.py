from rest_framework import serializers

class LoginSerializer(serializers.Serializer):
    username=serializers.CharField()
    password=serializers.CharField(write_only=True,trim_whitespace=False)
    
class GoogleLoginSerializer(serializers.Serializer):

    credential = serializers.CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )


class SendOTPSerializer(serializers.Serializer):
    phone_no = serializers.RegexField(
        regex=r"^[6-9]\d{9}$",
        error_messages={
            "invalid": "Enter a valid 10-digit Indian phone number."
        }
    )


class VerifyOTPSerializer(serializers.Serializer):
    phone_no = serializers.RegexField(
        regex=r"^[6-9]\d{9}$"
    )

    otp = serializers.RegexField(
        regex=r"^\d{6}$",
        error_messages={
            "invalid": "OTP must contain exactly 6 digits."
        }
    )


class SignupSerializer(serializers.Serializer):
    phone_no = serializers.RegexField(
        regex=r"^[6-9]\d{9}$"
    )

    signup_token = serializers.CharField(
        write_only=True,
        trim_whitespace=True
    )

    username = serializers.CharField(
        max_length=150,
        trim_whitespace=True
    )

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        trim_whitespace=False
    )

    account_number = serializers.RegexField(
        regex=r"^\d{9,18}$",
        error_messages={
            "invalid": "Enter a valid bank account number."
        }
    )

    ifsc_code = serializers.CharField(
        max_length=11,
        min_length=11
    )

    def validate_ifsc_code(self, value):
        value = value.upper()

        import re

        if not re.fullmatch(r"^[A-Z]{4}0[A-Z0-9]{6}$", value):
            raise serializers.ValidationError(
                "Enter a valid IFSC code."
            )

        return value

from rest_framework import serializers


class SendPasswordResetOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()


class VerifyPasswordResetOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()

    otp = serializers.RegexField(
        regex=r"^\d{6}$",
        error_messages={
            "invalid": "OTP must contain exactly 6 digits."
        }
    )


class ResetPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()

    reset_token = serializers.CharField(
        write_only=True
    )

    new_password = serializers.CharField(
        write_only=True,
        min_length=8,
        trim_whitespace=False
    )

    confirm_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    def validate(self, attrs):

        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })

        return attrs


from rest_framework import serializers


class CitizenVehicleSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    vehicle_no = serializers.CharField()
    vehicle_model = serializers.CharField()
    registered_rto = serializers.CharField(
        allow_null=True
    )


class CitizenBankDetailsSerializer(serializers.Serializer):
    account_number = serializers.CharField(
        allow_null=True
    )
    ifsc_code = serializers.CharField(
        allow_null=True
    )


class CitizenProfileSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    full_name = serializers.CharField()
    email = serializers.EmailField()
    phone_no = serializers.CharField()
    home_rto = serializers.CharField(
        allow_null=True
    )

    vehicles = CitizenVehicleSerializer(many=True)

    bank_details = CitizenBankDetailsSerializer()
