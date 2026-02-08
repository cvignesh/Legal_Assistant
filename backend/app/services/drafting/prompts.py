FACT_EXTRACTION_PROMPT = """
You are an expert Legal Clerk. 
Task: Extract structured facts from the user's story for a legal petition.

User Story:
{user_story}

Instructions:
1. Extract a chronological list of events.
2. Identify the Complainant and Accused (if mentioned).
3. Extract specific details: Dates (as a single string), Amounts, Places.
4. Identify the core allegation (e.g., Cheating, Breach of Trust).

Output JSON format matching 'FactExtractionResult':
{{
    "chronology": ["Event 1", "Event 2"],
    "accused_details": "Name/Address or Unknown",
    "complainant_details": "Name/Address or User",
    "core_allegation": "Cheating u/s 420",
    "monetary_details": "Rs. 10 Lakhs",
    "place_of_occurence": "Delhi",
    "date_of_occurence": "1st Jan 2024 to 1st March 2024"
}}
"""

LEGAL_MAPPING_PROMPT = """
You are an expert Indian Legal Consultant. 
Task: Analyze the user's story and extract specific legal violations under ANY applicable Indian Law.

**Core Instruction**:
1. **Criminal Law**: You MUST use the **Bharatiya Nyaya Sanhita, 2023 (BNS)**. Do NOT use IPC.
   - Example: Use BNS 318 for Cheating (not IPC 420).
2. **Other Laws**: For Civil, Property, Family, etc., identify ANY applicable Indian law (e.g., Transfer of Property Act, Registration Act).

Facts:
{facts_json}

Output Guidelines:
1. Identify the Act Name (e.g., "Bharatiya Nyaya Sanhita", "Registration Act").
2. Identify the specific Section/Rule/Article.
3. Provide a concise reasoning for why this section applies to the facts.
4. Output MUST be a clean JSON array.

Output Format:
[
    {{
        "act": "Name of the Act",
        "section": "Section Number",
        "reasoning": "Explanation of applicability..."
    }}
]
"""

SUBSTANTIVE_ANALYSIS_PROMPT = """
You are a Senior Legal Counsel reviewing a draft petition.
Your goal is to ensure the "Legal Ingredients" (essential elements required to prove the offense or claim) are fully met for the SECTIONS identified below.

Case Context:
User Story: {user_story}
Identified Sections: {sections}

Instructions:
1. For EACH section listed in 'Identified Sections', determine its essential legal ingredients under Indian Law (BNS, Contract Act, Registration Act, etc.).
2. Analyze the 'User Story' to see if specific facts supporting these ingredients are present.
3. If an ingredient is WEAK or MISSING, generate a detailed CLARIFYING QUESTION to help the user strengthen the petition.

Note:
- Be specific to the section. E.g., for BNS 318 (Cheating), look for "Deception" and "Dishonest Inducement".
- For Civil/Property sections, look for procedural requirements (Notice, Registration, etc.).

Output JSON:
[
    {{
        "section": "The actual section from Identified Sections",
        "missing_ingredient": "Name of the missing legal element",
        "question": "Clarifying question to establish this element...",
        "strength_score": 4
    }}
]

Note: Return an empty list if the strength_score is high (> 8) and all ingredients are prima facie satisfied.
"""
