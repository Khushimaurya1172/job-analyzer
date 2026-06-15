import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const { jd, resumeText, resumeBase64, isPdf, tab } = await request.json();

    const systemPrompt = `You are a brutally honest career advisor. Analyze the resume against the job description.
Return ONLY a valid JSON object — no markdown, no backticks — with this exact structure:
{
  "score": <number 0-100>,
  "verdict": "<2-3 sentence blunt honest verdict about fit>",
  "matched_skills": ["<skill or qualification that matches>"],
  "missing_skills": ["<specific skill/tool/tech that JD needs but resume lacks>"],
  "missing_experience": ["<experience gaps or level mismatches>"],
  "what_to_add_to_resume": ["<specific thing to add/rewrite in resume to improve match>"],
  "honest_advice": ["<direct actionable step the person should take>"]
}`;

    let userContent;
    
    if (tab === "upload" && isPdf && resumeBase64) {
      userContent = [
        {
          type: "document",
          source: {
            type: "base64",
            media_type: "application/pdf",
            data: resumeBase64,
          },
        },
        {
          type: "text",
          text: `JOB DESCRIPTION:\n${jd}\n\nAnalyze my resume against this job description.`,
        },
      ];
    } else {
      userContent = `RESUME:\n${resumeText}\n\nJOB DESCRIPTION:\n${jd}\n\nAnalyze my resume against this job description.`;
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: "user", content: userContent }],
      }),
    });

    if (!response.ok) {
      const errData = await response.text();
      return NextResponse.json({ error: `Anthropic API error: ${errData}` }, { status: response.status });
    }

    const data = await response.json();
    const raw = data.content?.map((c) => c.text || "").join("") || "";
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);

    return NextResponse.json(parsed);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to parse data or complete analysis." }, { status: 500 });
  }
}