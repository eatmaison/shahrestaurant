-- Keep Shah's standard tap-beer pours separate from packaged stock.
CREATE OR REPLACE FUNCTION public.shah_taurus_require_tap_volume()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $guard$
BEGIN
  IF EXISTS (SELECT 1 FROM public.shah_stock_items i WHERE i.id=NEW.item_id
    AND i.name ~* '^tap[ ]+beer([ ]|$)'
    AND (i.keg IS NULL OR NEW.deducted_ml IS DISTINCT FROM NEW.units::bigint * 300)) THEN
    RAISE EXCEPTION 'tap beer requires configured keg stock and 300 ml per glass' USING ERRCODE='PZ300';
  END IF;
  RETURN NEW;
END;
$guard$;

CREATE OR REPLACE TRIGGER shah_taurus_tap_volume_guard
BEFORE INSERT ON public.shah_taurus_stock_lines
FOR EACH ROW EXECUTE FUNCTION public.shah_taurus_require_tap_volume();
