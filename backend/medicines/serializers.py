from rest_framework import serializers
from .models import Medicine
class MedicineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medicine
        fields = ('id','name','dosage','instructions','start_date','end_date','is_active','created_at')
        read_only_fields = ('id','created_at')
    def validate(self, data):
        start = data.get('start_date', getattr(self.instance, 'start_date', None))
        end = data.get('end_date', getattr(self.instance, 'end_date', None))
        if start and end and end < start:
            raise serializers.ValidationError('End date cannot be earlier than start date.')
        return data
