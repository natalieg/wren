import { useState } from 'react'
import { SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS, loadSettings } from '../utils/settings'
import useStorageSync from './useStorageSync'

const parseSettings = (raw) => ({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) })

function useSettings() {
    const [settings, setSettings] = useState(loadSettings)

    useStorageSync(SETTINGS_STORAGE_KEY, settings, setSettings, parseSettings)

    const updateSetting = (key, value) => {
        setSettings(current => ({ ...current, [key]: value }))
    }

    return { settings, updateSetting }
}

export default useSettings
