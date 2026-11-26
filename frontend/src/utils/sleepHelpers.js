export const TYPICAL_STAGES = {
  deep_sleep_pct: 53,
  rem_sleep_pct: 23,
  light_sleep_pct: 24,
}

export const SAMPLE_FORM_DATA = {
  age: '32',
  gender: 'Female',
  bedtime: '23:00',
  wakeup_time: '06:30',
  sleep_duration: '7.5',
  awakenings: 1,
  deep_sleep_pct: '58',
  rem_sleep_pct: '22',
  light_sleep_pct: '20',
  caffeine_intake: 25,
  alcohol_consumption: 0,
  exercise_frequency: 3,
  smoking_status: 'Non-Smoker',
}

export const EMPTY_FORM_DATA = {
  age: '',
  gender: '',
  bedtime: '',
  wakeup_time: '',
  sleep_duration: '',
  awakenings: null,
  deep_sleep_pct: '',
  rem_sleep_pct: '',
  light_sleep_pct: '',
  caffeine_intake: null,
  alcohol_consumption: null,
  exercise_frequency: null,
  smoking_status: '',
}

export function extractHour(timeStr) {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return null
  const hr = parseInt(timeStr.split(':')[0], 10)
  return Number.isNaN(hr) ? null : hr
}

export function calculateSleepDuration(bedtime, wakeupTime) {
  if (!/^\d{2}:\d{2}$/.test(bedtime || '') || !/^\d{2}:\d{2}$/.test(wakeupTime || '')) {
    return ''
  }
  const [bh, bm] = bedtime.split(':').map(Number)
  const [wh, wm] = wakeupTime.split(':').map(Number)
  const bedMins = bh * 60 + bm
  const wakeMins = wh * 60 + wm
  let diff = wakeMins - bedMins
  if (diff <= 0) diff += 24 * 60
  const hours = Math.round((diff / 60) * 10) / 10
  return String(hours)
}

export function getStageTotal(form) {
  const d = parseFloat(form.deep_sleep_pct)
  const r = parseFloat(form.rem_sleep_pct)
  const l = parseFloat(form.light_sleep_pct)
  const total =
    (Number.isNaN(d) ? 0 : d) +
    (Number.isNaN(r) ? 0 : r) +
    (Number.isNaN(l) ? 0 : l)
  return Math.round(total * 10) / 10
}

export function validateStep1(form) {
  const errors = {}
  const age = Number(form.age)
  if (form.age === '' || Number.isNaN(age) || !Number.isInteger(age)) {
    errors.age = 'Please enter a valid whole number for age.'
  } else if (age < 9 || age > 69) {
    errors.age = 'Age must be between 9 and 69 years.'
  }
  if (!form.gender) {
    errors.gender = 'Please select Female or Male.'
  }
  return errors
}

export function validateStep2(form) {
  const errors = {}
  if (!/^\d{2}:\d{2}$/.test(form.bedtime || '')) {
    errors.bedtime = 'Select a valid bedtime (HH:MM).'
  }
  if (!/^\d{2}:\d{2}$/.test(form.wakeup_time || '')) {
    errors.wakeup_time = 'Select a valid wake-up time (HH:MM).'
  }
  const dur = parseFloat(form.sleep_duration)
  if (form.sleep_duration === '' || Number.isNaN(dur)) {
    errors.sleep_duration = 'Enter sleep duration in hours.'
  } else if (dur < 5.0 || dur > 10.0) {
    errors.sleep_duration = 'Sleep duration must be between 5.0 and 10.0 hrs.'
  }
  if (form.awakenings === null || form.awakenings === undefined) {
    errors.awakenings = 'Select nighttime awakenings (0–4+).'
  }

  const deep = parseFloat(form.deep_sleep_pct)
  const rem = parseFloat(form.rem_sleep_pct)
  const light = parseFloat(form.light_sleep_pct)

  if (Number.isNaN(deep) || Number.isNaN(rem) || Number.isNaN(light)) {
    errors.stages = 'Enter all three sleep stage percentages or click "Use typical values".'
  } else if (deep < 0 || rem < 0 || light < 0) {
    errors.stages = 'Stage percentages cannot be negative.'
  } else {
    const sum = deep + rem + light
    if (Math.abs(sum - 100) > 0.01) {
      errors.stages = `Sleep stages must add up to 100% (currently ${Math.round(sum * 10) / 10}%).`
    }
  }
  return errors
}

export function validateStep3(form) {
  const errors = {}
  if (form.caffeine_intake === null || form.caffeine_intake === undefined) {
    errors.caffeine_intake = 'Select your daily caffeine intake.'
  }
  if (form.alcohol_consumption === null || form.alcohol_consumption === undefined) {
    errors.alcohol_consumption = 'Select drinks consumed before bed.'
  }
  if (form.exercise_frequency === null || form.exercise_frequency === undefined) {
    errors.exercise_frequency = 'Select your weekly exercise frequency.'
  }
  if (!form.smoking_status) {
    errors.smoking_status = 'Select your current smoking status.'
  }
  return errors
}

export function buildApiPayload(form) {
  return {
    age: parseInt(form.age, 10),
    gender: form.gender,
    bedtime: form.bedtime,
    wakeup_time: form.wakeup_time,
    sleep_duration: parseFloat(form.sleep_duration),
    awakenings: Number(form.awakenings),
    use_typical_stages: false,
    deep_sleep_pct: parseFloat(form.deep_sleep_pct),
    rem_sleep_pct: parseFloat(form.rem_sleep_pct),
    light_sleep_pct: parseFloat(form.light_sleep_pct),
    caffeine_intake: Number(form.caffeine_intake),
    alcohol_consumption: Number(form.alcohol_consumption),
    exercise_frequency: Number(form.exercise_frequency),
    smoking_status: form.smoking_status,
  }
}

export function formFromPredictionInputs(inputs) {
  return {
    age: String(inputs.age),
    gender: inputs.gender,
    bedtime: inputs.bedtime,
    wakeup_time: inputs.wakeup_time,
    sleep_duration: String(inputs.sleep_duration),
    awakenings: Number(inputs.awakenings),
    deep_sleep_pct: String(inputs.deep_sleep_pct),
    rem_sleep_pct: String(inputs.rem_sleep_pct),
    light_sleep_pct: String(inputs.light_sleep_pct),
    caffeine_intake: Number(inputs.caffeine_intake),
    alcohol_consumption: Number(inputs.alcohol_consumption),
    exercise_frequency: Number(inputs.exercise_frequency),
    smoking_status: inputs.smoking_status,
  }
}

export function evaluatePasswordStrength(password) {
  if (!password) {
    return { score: 0, label: '', color: 'bg-[#E2DFD7]', textColor: 'text-[#6B7678]' }
  }
  let score = 0
  if (password.length >= 8) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password)) score += 1
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1

  if (score <= 1) {
    return { score: 1, label: 'Weak · use 8+ characters', color: 'bg-[#B93E32]', textColor: 'text-[#B93E32]' }
  }
  if (score === 2) {
    return { score: 2, label: 'Fair · add numbers or symbols', color: 'bg-[#C07321]', textColor: 'text-[#C07321]' }
  }
  if (score === 3) {
    return { score: 3, label: 'Good password', color: 'bg-[#247A5B]', textColor: 'text-[#247A5B]' }
  }
  return { score: 4, label: 'Strong password', color: 'bg-[#247A5B]', textColor: 'text-[#247A5B]' }
}

export function getUserInitials(user) {
  if (!user) return ''
  const f = (user.first_name || '').trim()[0] || ''
  const l = (user.last_name || '').trim()[0] || ''
  return (f + l).toUpperCase() || 'U'
}

export function formatDateShort(isoString) {
  if (!isoString) return ''
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(isoString))
  } catch {
    return isoString
  }
}

export function formatTime12h(hhmm) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return hhmm || '--:--'
  const [hStr, mStr] = hhmm.split(':')
  const h = parseInt(hStr, 10)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${String(hour12).padStart(2, '0')}:${mStr} ${suffix}`
}
