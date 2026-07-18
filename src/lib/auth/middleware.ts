import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '../supabase/admin';

export const requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.status(401).json({ error: 'Missing authorization header' });
    return;
  }

  const token = authHeader.replace('Bearer ', '');
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !user) {
    res.status(401).json({ error: 'Invalid or expired token' });
    return;
  }

  (req as any).user = user;
  (req as any).clinicId = user.app_metadata?.clinic_id || user.user_metadata?.clinic_id;
  (req as any).role = user.app_metadata?.role || user.user_metadata?.role;

  next();
};

export const requireRole = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = (req as any).role;
    if (!role || !roles.includes(role)) {
      res.status(403).json({ error: 'Forbidden: insufficient permissions' });
      return;
    }
    next();
  };
};
