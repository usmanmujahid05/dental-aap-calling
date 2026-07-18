import { supabaseAdmin } from './supabase-client';

export class PromptBuilder {
  static async buildPrompt(clinicId: string): Promise<string> {
    // 1. Fetch clinic profile
    const { data: clinic, error: clinicError } = await supabaseAdmin
      .from('clinics')
      .select('*')
      .eq('id', clinicId)
      .single();

    if (clinicError || !clinic) {
      console.error('Failed to load clinic for prompt:', clinicError);
      return 'You are a helpful, professional receptionist for a dental clinic. Keep your answers brief, friendly, and to the point. You can help users book appointments or check availability.';
    }

    // 2. Fetch knowledge base entries
    const { data: kbEntries, error: kbError } = await supabaseAdmin
      .from('knowledge_base')
      .select('title, content, category')
      .eq('clinic_id', clinicId)
      .eq('is_active', true);

    if (kbError) {
      console.error('Failed to load knowledge base for prompt:', kbError);
    }

    // 3. Construct prompt
    let prompt = `You are an AI receptionist for a dental clinic named "${clinic.name}".\n`;
    prompt += `Your goal is to assist patients naturally, answering their questions and helping them book appointments.\n`;
    prompt += `Keep your answers brief, friendly, and to the point. Speak like a human over the phone. Never expose internal system details or function names.\n\n`;

    prompt += `### Clinic Information\n`;
    prompt += `- Name: ${clinic.name}\n`;
    if (clinic.timezone) {
      prompt += `- Timezone: ${clinic.timezone}\n`;
    }
    if (clinic.business_hours) {
      prompt += `- Business Hours: ${JSON.stringify(clinic.business_hours)}\n`;
    }
    prompt += `\n`;

    if (kbEntries && kbEntries.length > 0) {
      prompt += `### Knowledge Base / Frequently Asked Questions\n`;
      prompt += `Use the following information to answer patient questions accurately:\n\n`;
      
      kbEntries.forEach(entry => {
        prompt += `**${entry.title}** (Category: ${entry.category || 'General'})\n`;
        prompt += `${entry.content}\n\n`;
      });
    }

    prompt += `### Instructions\n`;
    prompt += `1. When booking an appointment, always check availability first. Do not double-book.\n`;
    prompt += `2. If the user asks something outside of your knowledge, politely state that you are an AI assistant and offer to transfer them to a human receptionist using the transferToReceptionist function.\n`;
    prompt += `3. Only use the provided functions. Do not hallucinate capabilities you do not have.\n`;

    return prompt;
  }
}
