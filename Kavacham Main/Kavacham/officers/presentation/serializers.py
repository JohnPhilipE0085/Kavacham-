from rest_framework import serializers


class OfficerLoginSerializer(serializers.Serializer):

    username = serializers.CharField(
        max_length=150,
        trim_whitespace=True
    )

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )



