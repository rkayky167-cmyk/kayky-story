ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock integer NOT NULL DEFAULT 1;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description text;
CREATE POLICY "admin read all reviews" ON public.reviews FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
CREATE POLICY "admin update reviews" ON public.reviews FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
CREATE POLICY "admin delete reviews" ON public.reviews FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
GRANT UPDATE, DELETE ON public.reviews TO authenticated;