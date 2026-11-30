import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  AtSign,
  BookOpen,
  Building2,
  Calendar,
  GraduationCap,
  Link2,
  User,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { getErrorMessage } from "../services/errorMessage";
import { getPublicProfileByUserId } from "../services/userProfileService";
import type { PublicUserProfile } from "../types/user";
import { gradeLabelKey } from "../utils/grades";
import { formatUserRole } from "../utils/userRole";
import Alert from "./ui/Alert";
import Avatar from "./ui/Avatar";
import Badge from "./ui/Badge";
import Modal from "./ui/Modal";
import Skeleton from "./ui/Skeleton";
import VibeWave from "./ui/VibeWave";

interface UserPublicProfileModalProps {
  userId: string | null;
  eventId?: string;
  onClose: () => void;
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="mt-0.5 shrink-0 text-ink-400" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-ink-500">{label}</dt>
        <dd className="mt-0.5 text-[13px] font-medium break-words text-ink-800">
          {children}
        </dd>
      </div>
    </div>
  );
}

function genderLabelKey(gender?: number | string | null): string | null {
  if (gender == null) return null;
  const val = String(gender).trim().toLowerCase();
  if (val === "1" || val === "male") return "Gender_Male";
  if (val === "2" || val === "female") return "Gender_Female";
  if (val === "3" || val === "other") return "Gender_Other";
  if (val === "4" || val === "prefernotsay") return "Gender_PreferNotToSay";
  return null;
}

function formatBirthDate(dateStr?: string | null, lang = "tr"): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(lang.startsWith("en") ? "en-US" : "tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function isSafeLink(value?: string | null): boolean {
  return /^https?:\/\//i.test(value ?? "");
}

export default function UserPublicProfileModal({
  userId,
  eventId,
  onClose,
}: UserPublicProfileModalProps) {
  const { t, i18n } = useTranslation();
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setError(null);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);
    setProfile(null);

    getPublicProfileByUserId(userId, eventId)
      .then((data) => {
        if (!isMounted) return;
        setProfile(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        const msg =
          err instanceof Error && err.message === "PROFILE_UNAVAILABLE"
            ? t("Profile_Unavailable")
            : getErrorMessage(err) || t("Profile_LoadError");
        setError(msg);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [userId, eventId, t]);

  if (!userId) return null;

  const fullName = [profile?.firstName, profile?.lastName]
    .filter((v): v is string => Boolean(v && v.trim()))
    .join(" ");
  const displayName =
    profile?.title && fullName
      ? `${profile.title} ${fullName}`.trim()
      : fullName || (profile?.username ? `@${profile.username}` : "");

  const numericGrade =
    profile?.grade != null && !Number.isNaN(Number(profile.grade))
      ? Number(profile.grade)
      : null;
  const gradeKey = gradeLabelKey(numericGrade);
  const gKey = genderLabelKey(profile?.gender);
  const birthDate = formatBirthDate(profile?.dateOfBirth, i18n.language);

  const hasInfoRows = Boolean(
    profile &&
      (profile.university ||
        profile.faculty ||
        profile.department ||
        gradeKey ||
        gKey ||
        birthDate ||
        profile.socialMediaLink),
  );

  return (
    <Modal
      open
      bare
      size="md"
      ariaLabel={displayName || t("Profile_PublicTitle")}
      onClose={onClose}
    >
      <div
        className="relative h-24 overflow-hidden bg-brand-gradient sm:h-28"
        aria-hidden="true"
      >
        <VibeWave className="absolute inset-0 h-full w-full opacity-70" />
      </div>

      {loading ? (
        <div className="px-5 pb-6 sm:px-6">
          <div className="-mt-11 mb-4">
            <Skeleton className="size-20 rounded-full ring-4 ring-white" />
          </div>
          <Skeleton className="h-6 w-44" />
          <Skeleton className="mt-2 h-4 w-28" />
          <div className="mt-5 space-y-3 border-t border-ink-100 pt-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ) : error ? (
        <div className="px-5 py-6 sm:px-6">
          <Alert>{error}</Alert>
        </div>
      ) : profile ? (
        <div className="min-w-0">
          <div className="px-5 pb-5 sm:px-6">
            <div className="relative -mt-11 mb-3 w-fit rounded-full ring-4 ring-white">
              <Avatar
                name={displayName}
                src={profile.profilePictureUrl}
                className="size-20 text-xl"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {displayName && (
                <h2 className="text-[22px] leading-tight font-extrabold break-words text-ink-900 sm:text-[24px]">
                  {displayName}
                </h2>
              )}
              {profile.role != null && (
                <Badge tone="brand">{formatUserRole(profile.role, t)}</Badge>
              )}
            </div>

            {profile.username && (
              <p className="mt-0.5 text-sm break-all text-ink-500">@{profile.username}</p>
            )}

            {profile.bio && (
              <p className="mt-3 text-sm leading-relaxed break-words text-ink-600">
                {profile.bio}
              </p>
            )}
          </div>

          {hasInfoRows && (
            <dl className="divide-y divide-ink-100 border-t border-ink-100 px-5 py-1 sm:px-6">
              {profile.university && (
                <InfoRow
                  icon={<Building2 size={16} />}
                  label={t("Student_University")}
                >
                  {profile.university}
                </InfoRow>
              )}
              {profile.faculty && (
                <InfoRow
                  icon={<BookOpen size={16} />}
                  label={t("Student_Faculty")}
                >
                  {profile.faculty}
                </InfoRow>
              )}
              {(profile.department || gradeKey) && (
                <InfoRow
                  icon={<GraduationCap size={16} />}
                  label={
                    profile.department ? t("Student_Department") : t("UI_Grade")
                  }
                >
                  {[profile.department, gradeKey ? t(gradeKey) : null]
                    .filter(Boolean)
                    .join(" · ")}
                </InfoRow>
              )}
              {gKey && (
                <InfoRow
                  icon={<User size={16} />}
                  label={t("Profile_Gender")}
                >
                  {t(gKey)}
                </InfoRow>
              )}
              {birthDate && (
                <InfoRow
                  icon={<Calendar size={16} />}
                  label={t("Profile_BirthDate")}
                >
                  {birthDate}
                </InfoRow>
              )}
              {profile.socialMediaLink && (
                <InfoRow
                  icon={
                    isSafeLink(profile.socialMediaLink) ? (
                      <Link2 size={16} />
                    ) : (
                      <AtSign size={16} />
                    )
                  }
                  label={t("Student_SocialMedia")}
                >
                  {isSafeLink(profile.socialMediaLink) ? (
                    <a
                      href={profile.socialMediaLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-brand-600 underline decoration-brand-600/40 hover:text-brand-700"
                    >
                      {profile.socialMediaLink}
                    </a>
                  ) : (
                    profile.socialMediaLink
                  )}
                </InfoRow>
              )}
            </dl>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
