import { supabaseAdmin } from '../lib/supabase/admin';

export class KnowledgeBaseService {
  static async search(clinicId: string, query: string) {
    // In a real application, you would use pgvector and embeddings here.
    // For this prototype without pgvector, we use a simple full-text search or ilike search.
    
    // We will do a basic ilike search on title and content
    const { data, error } = await supabaseAdmin
      .from('knowledge_base')
      .select('title, content, category')
      .eq('clinic_id', clinicId)
      .eq('is_active', true)
      .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
      .limit(5);

    if (error) {
      console.error('KB Search Error:', error);
      throw error;
    }

    return data || [];
  }
}
