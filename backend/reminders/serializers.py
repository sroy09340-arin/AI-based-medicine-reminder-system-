from rest_framework import serializers
from .models import Reminder, DoseLog
class ReminderSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(source='medicine.name', read_only=True)
    class Meta:
        model = Reminder
        fields = ('id','medicine','medicine_name','scheduled_time','days','is_active','created_at')
        read_only_fields = ('id','created_at')
    def validate_medicine(self, medicine):
        request = self.context['request']
        if medicine.user_id != request.user.id:
            raise serializers.ValidationError('Select one of your own medicines.')
        return medicine
    def validate_days(self, value):
        allowed = {'MON','TUE','WED','THU','FRI','SAT','SUN'}
        if not isinstance(value, list) or any(day not in allowed for day in value):
            raise serializers.ValidationError('Use day codes: MON, TUE, WED, THU, FRI, SAT, SUN.')
        return value
class DoseLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = DoseLog
        fields = ('id','reminder','scheduled_for','status','note','recorded_at')
        read_only_fields = ('id','recorded_at')
    def validate_reminder(self, reminder):
        if reminder.user_id != self.context['request'].user.id:
            raise serializers.ValidationError('Invalid reminder.')
        return reminder
