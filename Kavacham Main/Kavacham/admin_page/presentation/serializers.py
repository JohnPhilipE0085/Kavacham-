from rest_framework import serializers


class AdminLoginSerializer(serializers.Serializer):
    username = serializers.CharField(
        max_length=150,
        trim_whitespace=True
    )

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )





class AdminProfileSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    admin_id = serializers.CharField()
    full_name = serializers.CharField(allow_blank=True)
    email = serializers.EmailField()
    phone_no = serializers.CharField(allow_blank=True, allow_null=True)
    role = serializers.CharField()


class AdminCitizenSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    username = serializers.CharField(allow_blank=True, allow_null=True)
    email = serializers.EmailField(allow_blank=True)
    phone_no = serializers.CharField(allow_blank=True)
    is_active = serializers.BooleanField()


class AdminOfficerSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    username = serializers.CharField(
        source="user.username",
        allow_blank=True,
        allow_null=True,
    )
    email = serializers.EmailField(source="user.email", allow_blank=True)
    phone_no = serializers.CharField(
        source="user.phone_no",
        allow_blank=True,
        allow_null=True,
    )
    is_active = serializers.BooleanField(source="user.is_active")
    officer_id = serializers.CharField()
    designation = serializers.CharField(allow_blank=True)
    rto = serializers.CharField(source="rto.name", allow_blank=True)
    station = serializers.CharField(allow_blank=True)
    officer_status = serializers.CharField(source="status")
