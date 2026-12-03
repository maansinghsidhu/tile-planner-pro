package app.tileplanner.pro;

import android.app.Activity;
import android.app.LocaleManager;
import android.content.Context;
import android.content.res.Configuration;
import android.os.Build;
import android.os.LocaleList;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

public final class AppLocaleManager {
    private static final String PREFS_NAME = "app_locale_prefs";
    private static final String KEY_LOCALE_TAG = "selected_locale_tag";
    public static final String SYSTEM_DEFAULT_TAG = "";

    public static final class SupportedAppLocale {
        public final String languageTag;
        public final String nativeName;
        public final String englishName;

        public SupportedAppLocale(String languageTag, String nativeName, String englishName) {
            this.languageTag = languageTag;
            this.nativeName = nativeName;
            this.englishName = englishName;
        }
    }

    public static final List<SupportedAppLocale> SUPPORTED_LOCALES = Collections.unmodifiableList(Arrays.asList(
            new SupportedAppLocale("en", "English", "English"),
            new SupportedAppLocale("es", "Español", "Spanish"),
            new SupportedAppLocale("pt-BR", "Português (Brasil)", "Portuguese (Brazil)"),
            new SupportedAppLocale("fr", "Français", "French"),
            new SupportedAppLocale("de", "Deutsch", "German"),
            new SupportedAppLocale("it", "Italiano", "Italian"),
            new SupportedAppLocale("ja", "日本語", "Japanese"),
            new SupportedAppLocale("ko", "한국어", "Korean"),
            new SupportedAppLocale("zh-CN", "简体中文", "Chinese (Simplified)"),
            new SupportedAppLocale("hi", "हिन्दी", "Hindi"),
            new SupportedAppLocale("id", "Bahasa Indonesia", "Indonesian"),
            new SupportedAppLocale("tr", "Türkçe", "Turkish"),
            new SupportedAppLocale("ar", "العربية", "Arabic")
    ));

    private AppLocaleManager() {}

    public static String getSelectedLocaleTag(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            LocaleManager localeManager = context.getSystemService(LocaleManager.class);
            if (localeManager != null) {
                LocaleList appLocales = localeManager.getApplicationLocales();
                if (!appLocales.isEmpty()) {
                    return normalizeSupportedTag(appLocales.get(0).toLanguageTag());
                }
                return SYSTEM_DEFAULT_TAG;
            }
        }
        String stored = context
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_LOCALE_TAG, SYSTEM_DEFAULT_TAG);
        return normalizeSupportedTag(stored != null ? stored : SYSTEM_DEFAULT_TAG);
    }

    public static void setApplicationLocale(Activity activity, String languageTag) {
        setApplicationLocale(activity, languageTag, true);
    }

    public static void setApplicationLocale(Activity activity, String languageTag, boolean recreateLegacy) {
        String normalized = normalizeSupportedTag(languageTag);
        activity.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_LOCALE_TAG, normalized)
                .apply();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            LocaleManager localeManager = activity.getSystemService(LocaleManager.class);
            if (localeManager != null) {
                localeManager.setApplicationLocales(
                        normalized.isEmpty()
                                ? LocaleList.getEmptyLocaleList()
                                : LocaleList.forLanguageTags(normalized)
                );
                return;
            }
        }
        if (recreateLegacy) {
            activity.recreate();
        }
    }

    public static Context wrapContext(Context base) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return base;
        }
        String tag = base
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_LOCALE_TAG, SYSTEM_DEFAULT_TAG);
        String normalized = normalizeSupportedTag(tag != null ? tag : SYSTEM_DEFAULT_TAG);
        return normalized.isEmpty() ? base : createLocalizedContext(base, normalized);
    }

    public static Context createLocalizedContext(Context base, String languageTag) {
        Locale locale = Locale.forLanguageTag(languageTag);
        Locale.setDefault(locale);
        Configuration config = new Configuration(base.getResources().getConfiguration());
        config.setLocale(locale);
        config.setLayoutDirection(locale);
        return base.createConfigurationContext(config);
    }

    public static String displayNameForTag(String tag, String systemDefaultLabel) {
        String normalized = normalizeSupportedTag(tag);
        if (normalized.isEmpty()) {
            return systemDefaultLabel;
        }
        for (SupportedAppLocale item : SUPPORTED_LOCALES) {
            if (item.languageTag.equalsIgnoreCase(normalized)) {
                return item.nativeName;
            }
        }
        return systemDefaultLabel;
    }

    public static String normalizeSupportedTag(String rawTag) {
        if (rawTag == null || rawTag.trim().isEmpty()) {
            return SYSTEM_DEFAULT_TAG;
        }
        String cleaned = rawTag.trim().replace('_', '-');
        for (SupportedAppLocale item : SUPPORTED_LOCALES) {
            if (item.languageTag.equalsIgnoreCase(cleaned)) {
                return item.languageTag;
            }
        }
        int dash = cleaned.indexOf('-');
        String langOnly = (dash >= 0 ? cleaned.substring(0, dash) : cleaned).toLowerCase(Locale.ROOT);
        switch (langOnly) {
            case "in":
            case "id":
                return "id";
            case "pt":
                return "pt-BR";
            case "zh":
                return "zh-CN";
            default:
                for (SupportedAppLocale item : SUPPORTED_LOCALES) {
                    if (item.languageTag.equalsIgnoreCase(langOnly)) {
                        return item.languageTag;
                    }
                }
                return SYSTEM_DEFAULT_TAG;
        }
    }
}
