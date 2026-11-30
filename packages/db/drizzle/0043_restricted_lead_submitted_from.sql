-- The order's IP address and country (0042) are personal data: once a lead is
-- restricted, they may not be written back either. Otherwise as 0001.
CREATE OR REPLACE FUNCTION app.guard_restricted_lead() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, app AS $f$
BEGIN
 IF OLD.customer_data_restricted_at IS NOT NULL THEN
   IF NEW.customer_data_restricted_at IS DISTINCT FROM OLD.customer_data_restricted_at
     OR (NEW.full_name IS DISTINCT FROM OLD.full_name AND NEW.full_name IS NOT NULL)
     OR (NEW.email IS DISTINCT FROM OLD.email AND NEW.email IS NOT NULL)
     OR (NEW.phone IS DISTINCT FROM OLD.phone AND NEW.phone IS NOT NULL)
     OR (NEW.country_code IS DISTINCT FROM OLD.country_code AND NEW.country_code IS NOT NULL)
     OR (NEW.payload IS DISTINCT FROM OLD.payload AND NEW.payload IS NOT NULL)
     OR (NEW.attribution IS DISTINCT FROM OLD.attribution AND NEW.attribution IS DISTINCT FROM '{}'::jsonb)
     OR (NEW.contact_id IS DISTINCT FROM OLD.contact_id AND NEW.contact_id IS NOT NULL)
     OR (NEW.external_ref IS DISTINCT FROM OLD.external_ref AND NEW.external_ref IS NOT NULL)
     OR (NEW.submitted_ip IS DISTINCT FROM OLD.submitted_ip AND NEW.submitted_ip IS NOT NULL)
     OR (NEW.submitted_country IS DISTINCT FROM OLD.submitted_country AND NEW.submitted_country IS NOT NULL) THEN
     RAISE EXCEPTION 'customer_data_restricted' USING ERRCODE = 'check_violation';
   END IF;
 END IF;
 RETURN NEW;
END;
$f$;
