// App.jsx
import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import './App.css';
import collegeLogo from './assets/gsssietw-logo.jpg';

// ===== SUPABASE CONFIGURATION (VITE) =====
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Supabase credentials not found! Check your .env.local file');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const App = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    wantResults: false,
    consent: false,
    ageGroup: '',
    gender: '',
    state: '',
    city: '',
    preExisting: '',
    preExistingConditions: [],
    preExistingOther: '',
    infected: '',
    severity: '',
    symptoms: [],
    symptomOther: '',
    vaccineType: '',
    vaccineOther: '',

    // NEW - Vaccine side effects
    vaccineSideEffects: '',
    vaccineEffects: [],
    vaccineEffectOther: '',

    // NEW - Infection after vaccination
    infectedAfterVax: '',
    doseAfterInfection: '',

    // NEW - Survey source
    surveySource: '',
    longCovid: '',
    longCovidEffects: [],
    longCovidOther: '',
    recoveryStatus: '0',
    familyDeath: '',
    deathAgeGroup: '',
    deathPreExisting: '',
    deathConditions: [],
    deathConditionsOther: '',
    deathVaccinated: ''
  });

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ===== OTP STATES =====
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);


  const handleChange = (field, value) => {
  setFormData(prev => {
    const updated = { ...prev, [field]: value };

    // If user is not vaccinated, clear vaccine-related follow-up answers
    if (field === 'vaccineType' && value === 'Not Vaccinated') {
      updated.vaccineSideEffects = '';
      updated.vaccineEffects = [];
      updated.vaccineEffectOther = '';
      updated.infectedAfterVax = '';
      updated.doseAfterInfection = '';
    }

    // If user says they have not had COVID-19,
    // clear questions related to infection after vaccination
    if (field === 'infected' && value === 'No') {
      updated.severity = '';
      updated.symptoms = [];
      updated.symptomOther = '';
      updated.infectedAfterVax = '';
      updated.doseAfterInfection = '';
    }

    // If user changes from Yes to No for vaccine side effects
    if (field === 'vaccineSideEffects' && value === 'No') {
      updated.vaccineEffects = [];
      updated.vaccineEffectOther = '';
    }

    // If user changes from Yes to No for infection after vaccination
    if (field === 'infectedAfterVax' && value === 'No') {
      updated.doseAfterInfection = '';
    }

    return updated;
  });

  if (errors[field]) {
    setErrors(prev => ({ ...prev, [field]: '' }));
  }
};

  const handleCheckboxGroup = (field, value, checked) => {
    setFormData(prev => {
      const current = [...prev[field]];
      if (checked) {
        current.push(value);
      } else {
        const index = current.indexOf(value);
        if (index > -1) current.splice(index, 1);
      }
      return { ...prev, [field]: current };
    });
  };

  // ===== SEND OTP =====
  const sendOtp = async () => {
    if (!formData.email.trim()) {
      setErrors(prev => ({
        ...prev,
        email: 'Please enter your email address first'
      }));
      return;
    }

    if (!/\S+@\S+\.\S+/.test(formData.email.trim())) {
      setErrors(prev => ({
        ...prev,
        email: 'Please enter a valid email address'
      }));
      return;
    }

    setOtpLoading(true);

    try {
      const response = await fetch(
        '/.netlify/functions/send-otp',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: formData.email.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error('OTP sending error:', data);
        alert(`❌ ${data.error || 'Failed to send OTP'}`);
        return;
      }

      setOtpSent(true);
      setOtp('');
      alert('✅ OTP has been sent to your email. Please check your inbox.');
    } catch (error) {
      console.error('OTP sending error:', error);
      alert('❌ Something went wrong while sending the OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  // ===== VERIFY OTP =====
  const verifyOtp = async () => {
    if (!otp.trim()) {
      alert('Please enter the OTP sent to your email.');
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      alert('Please enter the 6-digit OTP.');
      return;
    }

    setOtpLoading(true);

    try {
      const response = await fetch(
        '/.netlify/functions/verify-otp',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: formData.email.trim(),
            otp: otp.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error('OTP verification error:', data);
        alert(`❌ ${data.error || 'Invalid or expired OTP'}`);
        return;
      }

      setEmailVerified(true);
      alert('✅ Email verified successfully!');
    } catch (error) {
      console.error('OTP verification error:', error);
      alert('❌ Something went wrong while verifying the OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Full Name validation (Required)
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Please enter your full name';
    }

    // Email validation + OTP verification
    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    } else if (!emailVerified) {
      newErrors.email = 'Please verify your email address using the OTP';
    }

    // Consent (Required)
    if (!formData.consent) {
      newErrors.consent = 'You must agree to participate in this survey';
    }

    // Age Group (Required)
    if (!formData.ageGroup) {
      newErrors.ageGroup = 'Please select your age group';
    }

    // Pre-existing conditions (Required)
    if (!formData.preExisting) {
      newErrors.preExisting = 'Please indicate if you have pre-existing conditions';
    }

    // Infected status (Required)
    if (!formData.infected) {
      newErrors.infected = 'Please indicate if you have been infected with COVID-19';
    }

    // Severity (Required if infected is Yes)
    if (formData.infected === 'Yes' && !formData.severity) {
      newErrors.severity = 'Please select the severity of your infection';
    }

    // Symptoms (Required if infected is Yes)
    if (formData.infected === 'Yes' && formData.symptoms.length === 0 && !formData.symptomOther) {
      newErrors.symptoms = 'Please select at least one symptom you experienced';
    }

    // Vaccine Type (Required)
    if (!formData.vaccineType) {
      newErrors.vaccineType = 'Please select your vaccination status';
    }

    if (formData.vaccineType === 'Other' && !formData.vaccineOther.trim()) {
      newErrors.vaccineOther = 'Please specify your vaccine type';
    }

   // Vaccine-related questions are required only if the participant was vaccinated
if (formData.vaccineType !== 'Not Vaccinated') {

  // Vaccine side effects (Required)
  if (!formData.vaccineSideEffects) {
    newErrors.vaccineSideEffects =
      'Please indicate whether you experienced any health issues after vaccination';
  }

  // At least one side effect if Yes
  if (
    formData.vaccineSideEffects === 'Yes' &&
    formData.vaccineEffects.length === 0 &&
    !formData.vaccineEffectOther.trim()
  ) {
    newErrors.vaccineSideEffects =
      'Please select at least one health issue or specify Other';
  }

  // Infection after vaccination is relevant only if the participant
  // has had COVID-19
  if (formData.infected === 'Yes') {

    if (!formData.infectedAfterVax) {
      newErrors.infectedAfterVax =
        'Please indicate if you got infected after vaccination';
    }

    if (
      formData.infectedAfterVax === 'Yes' &&
      !formData.doseAfterInfection
    ) {
      newErrors.doseAfterInfection =
        'Please select after which dose you got infected';
    }
  }
}

    // Long COVID (Required)
    if (!formData.longCovid) {
      newErrors.longCovid = 'Please indicate if you experienced long-term COVID symptoms';
    }

    if (formData.longCovid === 'Yes' && formData.longCovidEffects.length === 0 && !formData.longCovidOther) {
      newErrors.longCovidEffects = 'Please select at least one long COVID effect';
    }

    // Recovery Status (Required)
    if (!formData.recoveryStatus) {
      newErrors.recoveryStatus = 'Please select your recovery status';
    }

    // Survey Source (Required)
    if (!formData.surveySource) {
      newErrors.surveySource =
        'Please select how you came to know about this survey';
    }

    // Family death (Required)
    if (!formData.familyDeath) {
      newErrors.familyDeath = 'Please indicate if any COVID-related death occurred in your family';
    }

    if (formData.familyDeath === 'Yes') {
      if (!formData.deathAgeGroup) {
        newErrors.deathAgeGroup = 'Please select the age group of the deceased';
      }
      if (!formData.deathPreExisting) {
        newErrors.deathPreExisting = 'Please indicate if the deceased had pre-existing conditions';
      }
      if (formData.deathPreExisting === 'Yes' && formData.deathConditions.length === 0 && !formData.deathConditionsOther) {
        newErrors.deathConditions = 'Please select at least one pre-existing condition';
      }
      if (!formData.deathVaccinated) {
        newErrors.deathVaccinated = 'Please indicate if the deceased was vaccinated';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ===== SAVE TO SUPABASE WITH DUPLICATE PREVENTION =====
  const saveToSupabase = async () => {
    setIsSubmitting(true);

    // Prevent double submission (session check)
    if (sessionStorage.getItem('survey_submitted') === 'true') {
      alert('You have already submitted this survey. Only one response is allowed.');
      setIsSubmitting(false);
      return;
    }

    // Check for duplicate email in database
    if (formData.email && formData.email.trim()) {
      try {
        const { data: existing, error: checkError } = await supabase
          .from('survey_responses')
          .select('email, full_name')
          .eq('email', formData.email.trim())
          .maybeSingle();

        if (checkError && checkError.code !== 'PGRST116') {
          console.error('Error checking duplicate:', checkError);
        }

        if (existing) {
          alert(`❌ This email (${formData.email}) has already submitted a response. Each person can only submit once.`);
          setIsSubmitting(false);
          return;
        }
      } catch (error) {
        console.error('Error checking duplicate:', error);
        // Continue with submission even if check fails
      }
    }

    // Prepare data for Supabase
    const supabaseData = {
      full_name: formData.fullName.trim(),
      email: formData.email.trim(),
      want_results: formData.wantResults,
      consent: formData.consent ? 'Yes' : 'No',
      age_group: formData.ageGroup,
      gender: formData.gender || 'Not specified',
      state: formData.state || 'Not specified',
      city: formData.city || 'Not specified',
      pre_existing: formData.preExisting,
      pre_existing_conditions: formData.preExistingConditions || [],
      pre_existing_other: formData.preExistingOther || '',
      infected: formData.infected,
      severity: formData.severity || null,
      symptoms: formData.symptoms || [],
      symptom_other: formData.symptomOther || '',
      vaccine_type:
      formData.vaccineType === 'Other'
        ? formData.vaccineOther
        : formData.vaccineType,

      vaccine_other: formData.vaccineOther || '',

      // NEW
      vaccine_side_effects: formData.vaccineSideEffects,
      vaccine_effects: formData.vaccineEffects || [],
      vaccine_effect_other: formData.vaccineEffectOther || '',

      // Existing
      infected_after_vax: formData.infectedAfterVax,
      dose_after_infection: formData.doseAfterInfection || null,
      long_covid: formData.longCovid,
      long_covid_effects: formData.longCovidEffects || [],
      long_covid_other: formData.longCovidOther || '',
      recovery_status: formData.recoveryStatus,
      survey_source: formData.surveySource,
      family_death: formData.familyDeath,
      death_age_group: formData.deathAgeGroup || null,
      death_pre_existing: formData.deathPreExisting || null,
      death_conditions: formData.deathConditions || [],
      death_conditions_other: formData.deathConditionsOther || '',
      death_vaccinated: formData.deathVaccinated || null,
      submission_timestamp: new Date().toISOString()
    };

    try {
      const { data, error } = await supabase
        .from('survey_responses')
        .insert([supabaseData])
        .select();

      if (error) {
        // Check if it's a duplicate error (PostgreSQL unique violation)
        if (error.code === '23505') {
          alert('❌ This email has already been used. Each person can only submit once.');
          setIsSubmitting(false);
          return;
        }
        throw error;
      }
      
      console.log('✅ Data saved to Supabase:', data);
      
      // Mark as submitted for this session
      sessionStorage.setItem('survey_submitted', 'true');
      
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 5000);
      
      // Reset form
      setFormData({
        fullName: '',
        email: '',
        wantResults: false,
        consent: false,
        ageGroup: '',
        gender: '',
        state: '',
        city: '',
        preExisting: '',
        preExistingConditions: [],
        preExistingOther: '',
        infected: '',
        severity: '',
        symptoms: [],
        symptomOther: '',
        vaccineType: '',
        vaccineOther: '',
        // NEW
        vaccineSideEffects: '',
        vaccineEffects: [],
        vaccineEffectOther: '',
        // Existing
        infectedAfterVax: '',
        doseAfterInfection: '',
        // NEW
        surveySource: '',
        longCovid: '',
        longCovidEffects: [],
        longCovidOther: '',
        recoveryStatus: '0',
        familyDeath: '',
        deathAgeGroup: '',
        deathPreExisting: '',
        deathConditions: [],
        deathConditionsOther: '',
        deathVaccinated: ''
      });
      setErrors({});
      
    } catch (error) {
      console.error('❌ Error saving to Supabase:', error);
      alert('❌ There was an error submitting your survey. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      saveToSupabase();
    } else {
      const firstError = document.querySelector('.error-message');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  return (
    <div className="survey-container">
      {/* COLLEGE HEADER */}
      <div className="college-header">
        <div className="header-content">
          <img src={collegeLogo} alt="GSSSIETW Logo" className="college-logo" />
          <div className="college-info">
            <h2 className="college-name">GSSS INSTITUTE OF ENGINEERING AND TECHNOLOGY FOR WOMEN</h2>
            <p className="department-name">Department of Information Science and Engineering</p>
            <p className="project-title">Design of a Web-Based Data Collection and Analysis System for COVID-19 Impact Using Machine Learning</p>
          </div>
        </div>
      </div>

      {/* SURVEY HEADER */}
      <div className="survey-header">
        <h1 style={{ color: '#f8fbfc' }}>🦠 COVID-19 Impact Survey</h1>
        <p>Machine Learning Research Project | Confidential & Secure</p>
        <div className="badge">📊 Data for Risk Prediction & Impact Analysis</div>
        <div className="required-note">⚠️ Fields marked with <span className="required">*</span> are required</div>
      </div>

      <form onSubmit={handleSubmit} className="survey-form">
        {/* Consent Section */}
        <div className="form-section consent-section">
          <h2>📌 Participant Information & Consent</h2>
          <p className="consent-text">
            This survey is conducted for academic research purposes as part of a student project on COVID-19 impact analysis using Machine Learning.
            The information collected will remain anonymous and confidential and will only be used for educational and analytical purposes.
            You may skip any question you are not comfortable answering.
          </p>
          
          <div className="form-group">
            <label>Full Name <span className="required">*</span></label>
            <input
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              className="form-input"
            />
            {errors.fullName && <div className="error-message">{errors.fullName}</div>}
          </div>

          <div className="form-group">
            <label>
              Email Address <span className="required">*</span>
            </label>

            <input
              type="email"
              name="email"
              placeholder="Enter your email address"
              value={formData.email}
              onChange={(e) => {
                handleChange('email', e.target.value);
                setEmailVerified(false);
                setOtpSent(false);
              }}
              className="form-input"
            />

            <small className="help-text">
              Required for survey identification and result delivery
            </small>

            {!emailVerified && (
              <button
                type="button"
                className="btn-otp"
                onClick={sendOtp}
                disabled={otpLoading}
              >
                {otpLoading ? '⏳ Sending OTP...' : '📧 Send OTP'}
              </button>
            )}

            {otpSent && !emailVerified && (
              <div className="otp-section">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter the 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength="6"
                  className="form-input"
                />

                <button
                  type="button"
                  className="btn-otp"
                  onClick={verifyOtp}
                  disabled={otpLoading}
                >
                  {otpLoading ? '⏳ Verifying...' : '🔐 Verify OTP'}
                </button>
              </div>
            )}

            {emailVerified && (
              <div className="success-message">
                ✅ Email verified successfully
              </div>
            )}

            {errors.email && (
              <div className="error-message">{errors.email}</div>
            )}
          </div>

          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.wantResults}
                onChange={(e) => handleChange('wantResults', e.target.checked)}
              />
              <span>Would you like to access the analysis results via registered email?</span>
            </label>
            <small className="help-text">
              {formData.wantResults 
                ? '✅ You will receive a link to the analysis report once the study is completed.' 
                : 'ℹ️ Check this box if you want to receive the analysis results.'}
            </small>
          </div>

          <label className="consent-label">
            <input
              type="checkbox"
              checked={formData.consent}
              onChange={(e) => handleChange('consent', e.target.checked)}
            />
            I agree to participate in this survey. <span className="required">*</span>
          </label>
          {errors.consent && <div className="error-message">{errors.consent}</div>}
        </div>

        {/* SECTION 1 - Personal & Health Information */}
        <div className="form-section">
          <h2>🔷 SECTION 1 — Personal & Health Information</h2>
          
          <div className="form-group">
            <label>1. Age Group <span className="required">*</span></label>
            <div className="radio-group">
              {['Below 18', '18–30', '31–45', '46–60', 'Above 60'].map(age => (
                <label key={age}>
                  <input type="radio" name="ageGroup" value={age} checked={formData.ageGroup === age} onChange={(e) => handleChange('ageGroup', e.target.value)} />
                  {age}
                </label>
              ))}
            </div>
            {errors.ageGroup && <div className="error-message">{errors.ageGroup}</div>}
          </div>

          <div className="form-group">
            <label>2. Gender</label>
            <div className="radio-group">
              {['Male', 'Female', 'Other', 'Prefer not to say'].map(gender => (
                <label key={gender}>
                  <input type="radio" name="gender" value={gender} checked={formData.gender === gender} onChange={(e) => handleChange('gender', e.target.value)} />
                  {gender}
                </label>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>3. Location (Optional)</label>
              <input type="text" placeholder="State" value={formData.state} onChange={(e) => handleChange('state', e.target.value)} />
            </div>
            <div className="form-group">
              <label>&nbsp;</label>
              <input type="text" placeholder="City/District" value={formData.city} onChange={(e) => handleChange('city', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label>4. Did you have any pre-existing health conditions <strong>before contracting COVID-19</strong>?
            <span className="required">*</span>
            </label>
            <div className="radio-group">
              {['No', 'Yes'].map(opt => (
                <label key={opt}>
                  <input type="radio" name="preExisting" value={opt} checked={formData.preExisting === opt} onChange={(e) => handleChange('preExisting', e.target.value)} />
                  {opt}
                </label>
              ))}
            </div>
            {errors.preExisting && <div className="error-message">{errors.preExisting}</div>}
          </div>

          {formData.preExisting === 'Yes' && (
            <div className="form-group nested-group">
              <label>5. Select the applicable pre-existing health condition(s)</label>
              <div className="checkbox-group">
                {['Diabetes', 'Hypertension', 'Asthma / Respiratory Issues', 'Heart Disease'].map(cond => (
                  <label key={cond}>
                    <input type="checkbox" value={cond} checked={formData.preExistingConditions.includes(cond)} onChange={(e) => handleCheckboxGroup('preExistingConditions', cond, e.target.checked)} />
                    {cond}
                  </label>
                ))}
                <input type="text" placeholder="Other: ________" value={formData.preExistingOther} onChange={(e) => handleChange('preExistingOther', e.target.value)} className="inline-input" />
              </div>
            </div>
          )}
        </div>

        {/* SECTION 2 - COVID Infection & Vaccination Details */}
        <div className="form-section">
          <h2>🔷 SECTION 2 — COVID Infection & Vaccination Details</h2>

          <div className="form-group">
            <label>6. Have you ever been infected with COVID-19? <span className="required">*</span></label>
            <div className="radio-group">
              {['Yes', 'No'].map(opt => (
                <label key={opt}>
                  <input type="radio" name="infected" value={opt} checked={formData.infected === opt} onChange={(e) => handleChange('infected', e.target.value)} />
                  {opt}
                </label>
              ))}
            </div>
            {errors.infected && <div className="error-message">{errors.infected}</div>}
          </div>

          {formData.infected === 'Yes' && (
            <>
              <div className="form-group nested-group">
                <label>7. What was the severity of your most serious infection? <span className="required">*</span></label>
                <div className="radio-group">
                  {['Asymptomatic', 'Mild (No hospitalization)', 'Moderate (Medical care required)', 'Severe (Hospitalization / ICU)'].map(sev => (
                    <label key={sev}>
                      <input type="radio" name="severity" value={sev} checked={formData.severity === sev} onChange={(e) => handleChange('severity', e.target.value)} />
                      {sev}
                    </label>
                  ))}
                </div>
                {errors.severity && <div className="error-message">{errors.severity}</div>}
              </div>

              <div className="form-group">
                <label>8. Which symptoms did you experience? (Select all that apply) <span className="required">*</span></label>
                <div className="checkbox-group symptoms-grid">
                  {['Fever', 'Cough', 'Loss of taste/smell', 'Fatigue', 'Shortness of breath', 'Body ache', 'Sore throat', 'Diarrhea', 'No symptoms'].map(sym => (
                    <label key={sym}>
                      <input type="checkbox" value={sym} checked={formData.symptoms.includes(sym)} onChange={(e) => handleCheckboxGroup('symptoms', sym, e.target.checked)} />
                      {sym}
                    </label>
                  ))}
                  <input type="text" placeholder="Other: ________" value={formData.symptomOther} onChange={(e) => handleChange('symptomOther', e.target.value)} className="inline-input" />
                </div>
                {errors.symptoms && <div className="error-message">{errors.symptoms}</div>}
              </div>
            </>
          )}

          <div className="form-group">
            <label>9. Vaccine Type (if vaccinated) <span className="required">*</span></label>
            <div className="radio-group">
              {['Covishield', 'Covaxin', 'Other', 'Not Vaccinated'].map(vax => (
                <label key={vax}>
                  <input type="radio" name="vaccineType" value={vax} checked={formData.vaccineType === vax} onChange={(e) => handleChange('vaccineType', e.target.value)} />
                  {vax}
                </label>
              ))}
            </div>
            {errors.vaccineType && <div className="error-message">{errors.vaccineType}</div>}
            {formData.vaccineType === 'Other' && (
              <>
                <input type="text" placeholder="Please specify vaccine" value={formData.vaccineOther} onChange={(e) => handleChange('vaccineOther', e.target.value)} className="mt-2" />
                {errors.vaccineOther && <div className="error-message">{errors.vaccineOther}</div>}
              </>
            )}
          </div>

          {/* Questions 10-13 - Only for vaccinated participants */}
{formData.vaccineType !== 'Not Vaccinated' && formData.vaccineType !== '' && (
  <>
    {/* Question 10 */}
    <div className="form-group">
      <label>
        10. Did you experience any health issues after receiving the COVID-19 vaccine?
        <span className="required">*</span>
      </label>

      <div className="radio-group">
        {['Yes', 'No'].map(opt => (
          <label key={opt}>
            <input
              type="radio"
              name="vaccineSideEffects"
              value={opt}
              checked={formData.vaccineSideEffects === opt}
              onChange={(e) =>
                handleChange('vaccineSideEffects', e.target.value)
              }
            />
            {opt}
          </label>
        ))}
      </div>

      {errors.vaccineSideEffects && (
        <div className="error-message">
          {errors.vaccineSideEffects}
        </div>
      )}
    </div>

    {/* Question 11 */}
    {formData.vaccineSideEffects === 'Yes' && (
      <div className="form-group nested-group">
        <label>
          11. Which health issues did you experience?
          <span className="required">*</span>
        </label>

        <div className="checkbox-group">
          {[
            'Fever',
            'Fatigue',
            'Headache',
            'Body Pain',
            'Pain at Injection Site',
            'Allergic Reaction'
          ].map(effect => (
            <label key={effect}>
              <input
                type="checkbox"
                value={effect}
                checked={formData.vaccineEffects.includes(effect)}
                onChange={(e) =>
                  handleCheckboxGroup(
                    'vaccineEffects',
                    effect,
                    e.target.checked
                  )
                }
              />
              {effect}
            </label>
          ))}

          <input
            type="text"
            placeholder="Other: ________"
            value={formData.vaccineEffectOther}
            onChange={(e) =>
              handleChange('vaccineEffectOther', e.target.value)
            }
            className="inline-input"
          />
        </div>
      </div>
    )}

    {/* Question 12 */}
    <div className="form-group">
      <label>
        12. Were you infected with COVID-19 after vaccination?
        <span className="required">*</span>
      </label>

      <div className="radio-group">
        {['Yes', 'No'].map(opt => (
          <label key={opt}>
            <input
              type="radio"
              name="infectedAfterVax"
              value={opt}
              checked={formData.infectedAfterVax === opt}
              onChange={(e) =>
                handleChange('infectedAfterVax', e.target.value)
              }
            />
            {opt}
          </label>
        ))}
      </div>

      {errors.infectedAfterVax && (
        <div className="error-message">
          {errors.infectedAfterVax}
        </div>
      )}
    </div>

    {/* Question 13 */}
    {formData.infectedAfterVax === 'Yes' && (
      <div className="form-group nested-group">
        <label>
          13. If yes, after which dose?
          <span className="required">*</span>
        </label>

        <div className="radio-group">
          {[
            'After 1st Dose',
            'After 2nd Dose',
            'After Booster Dose'
          ].map(dose => (
            <label key={dose}>
              <input
                type="radio"
                name="doseAfterInfection"
                value={dose}
                checked={formData.doseAfterInfection === dose}
                onChange={(e) =>
                  handleChange('doseAfterInfection', e.target.value)
                }
              />
              {dose}
            </label>
          ))}
        </div>

        {errors.doseAfterInfection && (
          <div className="error-message">
            {errors.doseAfterInfection}
          </div>
        )}
      </div>
    )}
  </>
)}
        </div>

        {/* SECTION 3 - Recovery, Post-COVID & Family Impact */}
        <div className="form-section">
          <h2>🔷 SECTION 3 — Recovery, Post-COVID & Family Impact</h2>

          <div className="form-group">
            <label>14. Did you experience long-term/post-COVID symptoms? <span className="required">*</span></label>
            <div className="radio-group">
              {['Yes', 'No'].map(opt => (
                <label key={opt}>
                  <input type="radio" name="longCovid" value={opt} checked={formData.longCovid === opt} onChange={(e) => handleChange('longCovid', e.target.value)} />
                  {opt}
                </label>
              ))}
            </div>
            {errors.longCovid && <div className="error-message">{errors.longCovid}</div>}
          </div>

          {formData.longCovid === 'Yes' && (
            <div className="form-group nested-group">
              <label>15. Select applicable effects <span className="required">*</span></label>
              <div className="checkbox-group">
                {['Fatigue', 'Breathlessness', 'Memory Issues (Brain Fog)', 'Joint Pain', 'Hair Loss', 'Sleep Disturbances'].map(effect => (
                  <label key={effect}>
                    <input type="checkbox" value={effect} checked={formData.longCovidEffects.includes(effect)} onChange={(e) => handleCheckboxGroup('longCovidEffects', effect, e.target.checked)} />
                    {effect}
                  </label>
                ))}
                <input type="text" placeholder="Other: ________" value={formData.longCovidOther} onChange={(e) => handleChange('longCovidOther', e.target.value)} className="inline-input" />
              </div>
              {errors.longCovidEffects && <div className="error-message">{errors.longCovidEffects}</div>}
            </div>
          )}

          <div className="form-group">
          <label>
            16. Rate your recovery after COVID-19
            <span className="required">*</span>
          </label>

          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={formData.recoveryStatus}
            onChange={(e) => handleChange('recoveryStatus', e.target.value)}
            className="slider"
          />

          <div className="slider-value">
            <strong>{formData.recoveryStatus || 0}% Recovered</strong>
          </div>

          {errors.recoveryStatus && (
            <div className="error-message">{errors.recoveryStatus}</div>
          )}
          </div>

          <div className="form-group">
            <label>17. Did any COVID-related death occur in your family? <span className="required">*</span></label>
            <div className="radio-group">
              {['Yes', 'No'].map(opt => (
                <label key={opt}>
                  <input type="radio" name="familyDeath" value={opt} checked={formData.familyDeath === opt} onChange={(e) => handleChange('familyDeath', e.target.value)} />
                  {opt}
                </label>
              ))}
            </div>
            {errors.familyDeath && <div className="error-message">{errors.familyDeath}</div>}
          </div>

          {formData.familyDeath === 'Yes' && (
            <div className="nested-group">
              <div className="form-group">
                <label>18. Age group of the person <span className="required">*</span></label>
                <div className="radio-group">
                  {['Below 30', '30–50', '50–70', 'Above 70'].map(age => (
                    <label key={age}>
                      <input type="radio" name="deathAgeGroup" value={age} checked={formData.deathAgeGroup === age} onChange={(e) => handleChange('deathAgeGroup', e.target.value)} />
                      {age}
                    </label>
                  ))}
                </div>
                {errors.deathAgeGroup && <div className="error-message">{errors.deathAgeGroup}</div>}
              </div>

              <div className="form-group">
                <label>19. Did the person have pre-existing health conditions? <span className="required">*</span></label>
                <div className="radio-group">
                  {['Yes', 'No'].map(opt => (
                    <label key={opt}>
                      <input type="radio" name="deathPreExisting" value={opt} checked={formData.deathPreExisting === opt} onChange={(e) => handleChange('deathPreExisting', e.target.value)} />
                      {opt}
                    </label>
                  ))}
                </div>
                {errors.deathPreExisting && <div className="error-message">{errors.deathPreExisting}</div>}
              </div>

              {formData.deathPreExisting === 'Yes' && (
                <div className="form-group nested-group">
                  <label>20. Select applicable conditions <span className="required">*</span></label>
                  <div className="checkbox-group">
                    {['Diabetes', 'Hypertension', 'Asthma / Respiratory Issues', 'Heart Disease'].map(cond => (
                      <label key={cond}>
                        <input type="checkbox" value={cond} checked={formData.deathConditions.includes(cond)} onChange={(e) => handleCheckboxGroup('deathConditions', cond, e.target.checked)} />
                        {cond}
                      </label>
                    ))}
                    <input type="text" placeholder="Other: ________" value={formData.deathConditionsOther} onChange={(e) => handleChange('deathConditionsOther', e.target.value)} className="inline-input" />
                  </div>
                  {errors.deathConditions && <div className="error-message">{errors.deathConditions}</div>}
                </div>
              )}

              <div className="form-group">
                <label>21. Was the person vaccinated? <span className="required">*</span></label>
                <div className="radio-group">
                  {['Yes', 'No'].map(opt => (
                    <label key={opt}>
                      <input type="radio" name="deathVaccinated" value={opt} checked={formData.deathVaccinated === opt} onChange={(e) => handleChange('deathVaccinated', e.target.value)} />
                      {opt}
                    </label>
                  ))}
                </div>
                {errors.deathVaccinated && <div className="error-message">{errors.deathVaccinated}</div>}
              </div>
            </div>
          )}
          <div className="form-group">
        <label>
          22. How did you come to know about this survey?
          <span className="required">*</span>
        </label>

        <select
          value={formData.surveySource}
          onChange={(e) => handleChange('surveySource', e.target.value)}
          className="form-input"
        >
          <option value="">Select an option</option>
          <option value="College Faculty">College Faculty</option>
          <option value="Friends/Classmates">Friends/Classmates</option>
          <option value="Family/Relatives">Family/Relatives</option>
          <option value="College Website">College Website</option>
          <option value="Other">Other</option>
        </select>
        </div>

        

        {errors.surveySource && (
          <div className="error-message">{errors.surveySource}</div>
        )}
      </div>

        <div className="form-actions">
          <button type="submit" className="btn-submit" disabled={isSubmitting}>
            {isSubmitting ? '⏳ Submitting...' : '💾 Submit Survey'}
          </button>
        </div>

        {submitted && (
          <div className="success-message">
            ✅ Survey submitted successfully! 
            {formData.wantResults && ' You will receive the analysis results via email.'}
          </div>
        )}
      </form>
    </div>
  );
};

export default App;