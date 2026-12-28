export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME_REGEX = /^[\w.@+-]{3,30}$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

export function validatePasswordStrength(password) {
  const value = String(password || '');
  if (!value) return 'Password is required.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (/^\d+$/.test(value)) return 'Password cannot be entirely numeric.';
  return null;
}

export function validateRegisterForm(values) {
  const errors = {};
  const fullName = values.fullName.trim();
  const username = values.username.trim();
  const email = values.email.trim();

  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  if (!username) {
    errors.username = 'Username is required.';
  } else if (!USERNAME_REGEX.test(username)) {
    errors.username = 'Use 3–30 letters, numbers, or . _ @ + - characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const pwdError = validatePasswordStrength(values.password);
  if (pwdError) errors.password = pwdError;

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!values.acceptedDisclaimer) {
    errors.acceptedDisclaimer =
      'Please confirm you understand this app does not give medical advice.';
  }

  return errors;
}

export function validateLoginForm(values) {
  const errors = {};
  if (!values.username.trim()) {
    errors.username = 'Username is required.';
  }
  if (!values.password) {
    errors.password = 'Password is required.';
  }
  return errors;
}

export function validateMedicineForm(values) {
  const errors = {};
  if (!values.name.trim()) {
    errors.name = 'Medicine name is required.';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Medicine name must be at least 2 characters.';
  }

  if (!values.dosageAmount.trim()) {
    errors.dosageAmount = 'Dosage amount is required.';
  } else if (Number.isNaN(Number(values.dosageAmount)) || Number(values.dosageAmount) <= 0) {
    errors.dosageAmount = 'Enter a positive dosage amount.';
  }

  if (!values.times.length) {
    errors.times = 'Add at least one dose time.';
  } else {
    const unique = new Set(values.times);
    if (unique.size !== values.times.length) {
      errors.times = 'Remove duplicate dose times.';
    }
  }

  if (!values.days.length) {
    errors.days = 'Select at least one day of the week.';
  }

  if (!values.startDate) {
    errors.startDate = 'Start date is required.';
  }

  if (values.endDate && values.startDate && values.endDate < values.startDate) {
    errors.endDate = 'End date cannot be earlier than start date.';
  }

  return errors;
}

export function validateProfileForm(values) {
  const errors = {};
  if (!values.fullName.trim()) {
    errors.fullName = 'Full name is required.';
  }
  if (!values.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(values.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (values.age !== '' && values.age !== null && values.age !== undefined) {
    const age = Number(values.age);
    if (Number.isNaN(age) || age < 1 || age > 120) {
      errors.age = 'Age must be between 1 and 120.';
    }
  }
  if (values.heightCm !== '' && values.heightCm !== null && values.heightCm !== undefined) {
    const h = Number(values.heightCm);
    if (Number.isNaN(h) || h < 50 || h > 250) {
      errors.heightCm = 'Height must be between 50 and 250 cm.';
    }
  }
  if (values.weightKg !== '' && values.weightKg !== null && values.weightKg !== undefined) {
    const w = Number(values.weightKg);
    if (Number.isNaN(w) || w < 10 || w > 300) {
      errors.weightKg = 'Weight must be between 10 and 300 kg.';
    }
  }
  return errors;
}

export function validateCaregiverForm(values) {
  const errors = {};
  if (values.notifyEnabled) {
    if (!values.name.trim()) {
      errors.name = 'Caregiver name is required when notifications are enabled.';
    }
    if (!values.email.trim()) {
      errors.email = 'Caregiver email is required when notifications are enabled.';
    } else if (!isValidEmail(values.email)) {
      errors.email = 'Enter a valid caregiver email address.';
    }
  } else if (values.email.trim() && !isValidEmail(values.email)) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}
