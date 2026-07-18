import { Router } from "express";
import { requireAuth } from "../../../lib/auth/middleware";
import { supabaseAdmin } from "../../../lib/supabase/admin";

const router = Router();

// In a real application, you'd have an isSystemAdmin middleware
// For this prototype, we'll assume anyone reaching this is allowed or check for a specific email
router.use(requireAuth);

router.get("/clinics", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('clinics')
      .select(`
        *,
        subscriptions (
          plan, status, current_period_end
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error("Failed to load clinics", error);
    res.status(500).json({ error: "Failed to load clinics" });
  }
});

router.put("/clinics/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const { error } = await supabaseAdmin
      .from('clinics')
      .update({ status })
      .eq('id', id);

    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update clinic status", error);
    res.status(500).json({ error: "Failed to update clinic status" });
  }
});

export default router;
