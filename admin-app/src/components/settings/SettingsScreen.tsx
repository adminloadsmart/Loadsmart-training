'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDrawer } from '@/components/admin/ui/CommonDrawer';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { Input } from '@/components/admin/ui/Input';
import { SettingsCard, SettingsRow } from '@/components/settings/SettingsCard';
import {
  DEFAULT_TIMER_SETTINGS,
  MARGIN_STEP,
  SETTINGS_COPY as COPY,
  SETTINGS_SECTIONS,
} from '@/data/settings-data';
import { getOrderedRevealMotion } from '@/lib/animations';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useGetSettingsQuery,
  useSaveSettingsMutation,
} from '@/store/api/loadsmartOpsApi';
import type {
  SettingsReasonCode,
  SettingsVersionView,
} from '@/types/loadsmart-ops';
import { cn } from '@/lib/utils';
import type {
  MarginSettings,
  SettingsSectionId,
  TimerSetting,
} from '@/types/components/settings';

const sectionDomId = (id: SettingsSectionId) => `settings-${id}`;

const VALUE_INPUT_CLASSES = 'h-9 w-[88px] text-right tabular-nums';

function UnitInput({
  id,
  value,
  unit,
  onChange,
}: {
  id: string;
  value: string;
  unit: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Input
        id={id}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={VALUE_INPUT_CLASSES}
      />
      <span className="w-9 text-[12.5px] font-medium text-muted-foreground">
        {unit}
      </span>
    </div>
  );
}

// Super Admin → Settings (spec S03). Values are held locally until a settings
// endpoint exists; Save confirms they apply to loads posted from now on.
function SettingsForm({ current }: { current: SettingsVersionView }) {
  const [margin, setMargin] = React.useState<MarginSettings>({
    centralMargin: current.values.centralMarginPercent,
    marginFloor: current.values.marginFloorPercent,
  });
  const [floorDraft, setFloorDraft] = React.useState(
    String(current.values.marginFloorPercent)
  );
  const [timers, setTimers] = React.useState<TimerSetting[]>(
    DEFAULT_TIMER_SETTINGS.map((timer) => ({
      ...timer,
      value: String(current.values[timer.id]),
    }))
  );
  const [reasonCodes, setReasonCodes] = React.useState<SettingsReasonCode[]>(
    current.values.reasonCodes
  );
  const [saveSettings, { isLoading: isSaving }] = useSaveSettingsMutation();

  const [addingCode, setAddingCode] = React.useState(false);
  const [codeDraft, setCodeDraft] = React.useState('');
  const [activeSection, setActiveSection] =
    React.useState<SettingsSectionId>('margin');

  const goTo = (id: SettingsSectionId) => {
    setActiveSection(id);
    document.getElementById(sectionDomId(id))?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const sectionCounts: Partial<Record<SettingsSectionId, number>> = {
    'reason-codes': reasonCodes.length,
  };

  const stepMargin = (direction: 1 | -1) =>
    setMargin((current) => ({
      ...current,
      centralMargin: Math.max(
        0,
        Math.round((current.centralMargin + direction * MARGIN_STEP) * 10) / 10
      ),
    }));

  const updateTimer = (id: TimerSetting['id'], value: string) =>
    setTimers((current) =>
      current.map((timer) => (timer.id === id ? { ...timer, value } : timer))
    );

  const addCode = () => {
    const code = codeDraft.trim();
    if (!code) return;
    const slug = code.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (!reasonCodes.some((item) => item.code === slug))
      setReasonCodes((existing) => [
        ...existing,
        { code: slug, label: code, active: true },
      ]);
    setCodeDraft('');
    setAddingCode(false);
  };

  const save = async () => {
    const floor = Number(floorDraft);
    const numbers = Object.fromEntries(
      timers.map((timer) => [timer.id, Number(timer.value)])
    );
    if (Number.isNaN(floor) || Object.values(numbers).some(Number.isNaN)) {
      toast.error('Check the values', {
        description: 'Every setting must be a number.',
      });
      return;
    }
    try {
      await saveSettings({
        basedOnVersion: current.version,
        settings: {
          ...current.values,
          ...numbers,
          centralMarginPercent: margin.centralMargin,
          marginFloorPercent: floor,
          reasonCodes,
        },
      }).unwrap();
      toast.success(COPY.savedTitle, { description: COPY.savedDescription });
    } catch (saveError) {
      toast.error('Could not save settings', {
        description: getApiErrorMessage(saveError),
      });
    }
  };

  return (
    <div className="flex flex-col gap-[18px]">
      <motion.div
        {...getOrderedRevealMotion(0)}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-[12.5px] text-muted-foreground">
          {`${COPY.note} · version ${current.version}`}
        </p>
        <CommonButton
          type="button"
          label={isSaving ? 'Saving…' : COPY.save}
          onClick={save}
          disabled={isSaving}
        />
      </motion.div>

      <div className="flex gap-5">
        <nav
          aria-label={COPY.sectionsNav}
          className="sticky top-0 hidden w-[220px] shrink-0 flex-col gap-1 self-start lg:flex"
        >
          {SETTINGS_SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => goTo(section.id)}
              aria-current={activeSection === section.id ? 'true' : undefined}
              className={cn(
                'flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-[13.5px] font-semibold transition-colors',
                activeSection === section.id
                  ? 'bg-card text-primary shadow-sm ring-1 ring-border'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {section.label}
              {sectionCounts[section.id] !== undefined ? (
                <span className="text-[11.5px] font-medium tabular-nums text-muted-foreground">
                  {sectionCounts[section.id]}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <motion.div
          {...getOrderedRevealMotion(1)}
          className="flex min-w-0 flex-1 flex-col gap-4"
        >
          <SettingsCard id={sectionDomId('margin')} title={COPY.margin.title}>
            <SettingsRow label={COPY.margin.central}>
              <div className="flex items-center overflow-hidden rounded-lg border border-border">
                <button
                  type="button"
                  aria-label={COPY.margin.decrease}
                  onClick={() => stepMargin(-1)}
                  className="flex size-9 items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Minus aria-hidden="true" className="size-4" />
                </button>
                <span className="w-16 border-x border-border text-center text-[14px] font-bold tabular-nums">
                  {margin.centralMargin}%
                </span>
                <button
                  type="button"
                  aria-label={COPY.margin.increase}
                  onClick={() => stepMargin(1)}
                  className="flex size-9 items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Plus aria-hidden="true" className="size-4" />
                </button>
              </div>
            </SettingsRow>

            <SettingsRow
              label={COPY.margin.floor}
              hint={COPY.margin.floorHint}
              htmlFor="setting-margin-floor"
            >
              <UnitInput
                id="setting-margin-floor"
                value={floorDraft}
                unit="%"
                onChange={setFloorDraft}
              />
            </SettingsRow>
          </SettingsCard>

          <SettingsCard id={sectionDomId('timers')} title={COPY.timers.title}>
            {timers.map((timer) => (
              <SettingsRow
                key={timer.id}
                label={timer.label}
                hint={timer.hint}
                htmlFor={`setting-${timer.id}`}
              >
                <UnitInput
                  id={`setting-${timer.id}`}
                  value={timer.value}
                  unit={timer.unit}
                  onChange={(value) => updateTimer(timer.id, value)}
                />
              </SettingsRow>
            ))}
          </SettingsCard>

          <SettingsCard
            id={sectionDomId('reason-codes')}
            title={COPY.reasonCodes.title}
            action={
              <CommonButton
                type="button"
                variant="outline"
                onClick={() => setAddingCode(true)}
                label={
                  <>
                    <Plus aria-hidden="true" className="size-4" />
                    {COPY.reasonCodes.add}
                  </>
                }
              />
            }
          >
            <ul className="flex flex-wrap gap-2">
              {reasonCodes.map((code) => (
                <li
                  key={code.code}
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] font-medium"
                >
                  {code.label}
                </li>
              ))}
            </ul>
          </SettingsCard>
        </motion.div>
      </div>

      <CommonDrawer
        open={addingCode}
        onClose={() => {
          setAddingCode(false);
          setCodeDraft('');
        }}
        title={COPY.reasonCodes.addTitle}
        sub={COPY.reasonCodes.addSub}
      >
        <CommonInputText
          id="reason-code"
          label={COPY.reasonCodes.label}
          required
          value={codeDraft}
          onChange={(event) => setCodeDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') addCode();
          }}
        />
        <div className="flex justify-end">
          <CommonButton
            type="button"
            label={COPY.reasonCodes.confirm}
            disabled={!codeDraft.trim()}
            onClick={addCode}
          />
        </div>
      </CommonDrawer>
    </div>
  );
}

export function SettingsScreen() {
  const { data, isLoading, isError, error } = useGetSettingsQuery();

  if (isError) {
    return (
      <p className="text-[13px] text-error">{getApiErrorMessage(error)}</p>
    );
  }
  if (isLoading || !data) {
    return (
      <p className="text-[13px] text-muted-foreground">Loading settings…</p>
    );
  }
  // Remount on a new version so the form restarts from what was saved.
  return <SettingsForm key={data.version} current={data} />;
}
