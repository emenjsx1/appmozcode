-- Create device_registrations table for push notification management
CREATE TABLE IF NOT EXISTS device_registrations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    device_id TEXT NOT NULL,
    platform TEXT NOT NULL CHECK (platform IN ('ios', 'android')),
    push_token TEXT NOT NULL,
    app_version TEXT NOT NULL DEFAULT '1.0.0',
    os_version TEXT NOT NULL,
    device_model TEXT NOT NULL,
    registered_at TIMESTAMPTZ DEFAULT NOW(),
    last_active_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Ensure one registration per user per device
    UNIQUE(user_id, device_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_device_registrations_user_id ON device_registrations(user_id);
CREATE INDEX IF NOT EXISTS idx_device_registrations_platform ON device_registrations(platform);
CREATE INDEX IF NOT EXISTS idx_device_registrations_last_active ON device_registrations(last_active_at);
CREATE INDEX IF NOT EXISTS idx_device_registrations_push_token ON device_registrations(push_token);

-- Enable Row Level Security (RLS)
ALTER TABLE device_registrations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users can only see and manage their own device registrations
CREATE POLICY "Users can view their own device registrations" ON device_registrations
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own device registrations" ON device_registrations
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own device registrations" ON device_registrations
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own device registrations" ON device_registrations
    FOR DELETE USING (auth.uid() = user_id);

-- Create function to update last_active_at timestamp
CREATE OR REPLACE FUNCTION update_device_last_active()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_active_at = NOW();
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update last_active_at on updates
CREATE TRIGGER trigger_update_device_last_active
    BEFORE UPDATE ON device_registrations
    FOR EACH ROW
    EXECUTE FUNCTION update_device_last_active();

-- Create function to upsert device registration
CREATE OR REPLACE FUNCTION upsert_device_registration(
    p_user_id UUID,
    p_device_id TEXT,
    p_platform TEXT,
    p_push_token TEXT,
    p_app_version TEXT DEFAULT '1.0.0',
    p_os_version TEXT DEFAULT 'Unknown',
    p_device_model TEXT DEFAULT 'Unknown'
)
RETURNS device_registrations AS $$
DECLARE
    result device_registrations;
BEGIN
    -- Validate platform
    IF p_platform NOT IN ('ios', 'android') THEN
        RAISE EXCEPTION 'Invalid platform. Must be ios or android.';
    END IF;
    
    -- Upsert device registration
    INSERT INTO device_registrations (
        user_id,
        device_id,
        platform,
        push_token,
        app_version,
        os_version,
        device_model,
        last_active_at
    ) VALUES (
        p_user_id,
        p_device_id,
        p_platform,
        p_push_token,
        p_app_version,
        p_os_version,
        p_device_model,
        NOW()
    )
    ON CONFLICT (user_id, device_id)
    DO UPDATE SET
        platform = EXCLUDED.platform,
        push_token = EXCLUDED.push_token,
        app_version = EXCLUDED.app_version,
        os_version = EXCLUDED.os_version,
        device_model = EXCLUDED.device_model,
        last_active_at = NOW(),
        updated_at = NOW()
    RETURNING * INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on the function to authenticated users
GRANT EXECUTE ON FUNCTION upsert_device_registration TO authenticated;

-- Create function to get active devices for a user
CREATE OR REPLACE FUNCTION get_user_active_devices(p_user_id UUID)
RETURNS TABLE (
    id UUID,
    device_id TEXT,
    platform TEXT,
    device_model TEXT,
    os_version TEXT,
    app_version TEXT,
    last_active_at TIMESTAMPTZ,
    registered_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        dr.id,
        dr.device_id,
        dr.platform,
        dr.device_model,
        dr.os_version,
        dr.app_version,
        dr.last_active_at,
        dr.registered_at
    FROM device_registrations dr
    WHERE dr.user_id = p_user_id
    ORDER BY dr.last_active_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on the function to authenticated users
GRANT EXECUTE ON FUNCTION get_user_active_devices TO authenticated;

-- Create function to cleanup old device registrations
CREATE OR REPLACE FUNCTION cleanup_old_device_registrations()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Delete device registrations that haven't been active for more than 90 days
    DELETE FROM device_registrations
    WHERE last_active_at < NOW() - INTERVAL '90 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get push tokens for notification sending
CREATE OR REPLACE FUNCTION get_push_tokens_for_user(p_user_id UUID)
RETURNS TABLE (
    push_token TEXT,
    platform TEXT,
    device_model TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        dr.push_token,
        dr.platform,
        dr.device_model
    FROM device_registrations dr
    WHERE dr.user_id = p_user_id
      AND dr.last_active_at > NOW() - INTERVAL '30 days' -- Only active devices
    ORDER BY dr.last_active_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on the function to service role (for sending notifications)
GRANT EXECUTE ON FUNCTION get_push_tokens_for_user TO service_role;

-- Add comments for documentation
COMMENT ON TABLE device_registrations IS 'Stores device registration information for push notifications';
COMMENT ON COLUMN device_registrations.user_id IS 'Reference to the user who owns this device';
COMMENT ON COLUMN device_registrations.device_id IS 'Unique identifier for the device';
COMMENT ON COLUMN device_registrations.platform IS 'Device platform: ios or android';
COMMENT ON COLUMN device_registrations.push_token IS 'Push notification token from FCM/APNs';
COMMENT ON COLUMN device_registrations.app_version IS 'Version of the mobile app';
COMMENT ON COLUMN device_registrations.os_version IS 'Operating system version';
COMMENT ON COLUMN device_registrations.device_model IS 'Device model name';
COMMENT ON COLUMN device_registrations.last_active_at IS 'Last time this device was active';

COMMENT ON FUNCTION upsert_device_registration IS 'Inserts or updates a device registration';
COMMENT ON FUNCTION get_user_active_devices IS 'Returns all active devices for a user';
COMMENT ON FUNCTION cleanup_old_device_registrations IS 'Removes device registrations older than 90 days';
COMMENT ON FUNCTION get_push_tokens_for_user IS 'Returns push tokens for active devices of a user';