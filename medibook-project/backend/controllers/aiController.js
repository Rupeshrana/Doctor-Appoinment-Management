const { GoogleGenerativeAI } = require('@google/generative-ai');

// @desc   AI Symptom Checker
// @route  POST /api/ai/symptom-check
// @access Patient (protected)
const symptomCheck = async (req, res) => {
  const { symptoms } = req.body;

  if (!symptoms || symptoms.trim().length < 5) {
    return res.status(400).json({
      success: false,
      message: 'Please describe your symptoms in more detail'
    });
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    const systemContext = `You are a helpful medical assistant. 
    Based on the patient's symptoms, suggest which type of doctor (specialization) they should consult.
    Always:
    - Be friendly and empathetic
    - Suggest one primary specialization and optionally one secondary
    - Give brief self-care advice if appropriate
    - Always include a disclaimer that this is NOT a medical diagnosis
    - Keep response under 150 words
    
    Respond in this JSON format only:
    {
      "suggestedSpecialization": "Cardiologist",
      "secondarySpecialization": "General Physician",
      "advice": "Brief self-care tip",
      "disclaimer": "This is not a medical diagnosis. Please consult a qualified doctor.",
      "urgency": "routine" // one of: "routine", "soon", "urgent"
    }`;

    const prompt = `${systemContext}\n\nPatient symptoms: ${symptoms}`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Parse JSON from AI response
    let parsed;
    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[0] : responseText);
    } catch {
      // Fallback if AI doesn't return proper JSON
      parsed = {
        suggestedSpecialization: 'General Physician',
        advice: responseText,
        disclaimer: 'This is not a medical diagnosis. Please consult a qualified doctor.',
        urgency: 'routine'
      };
    }

    res.json({ success: true, data: parsed });
  } catch (error) {
    console.error('AI Error:', error.message);
    res.status(500).json({
      success: false,
      message: 'AI service temporarily unavailable. Please try again.'
    });
  }
};

module.exports = { symptomCheck };
