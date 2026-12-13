import { logger, task } from '@trigger.dev/sdk';

type PersonaCheckPayload = {
  brandId?: string;
  note?: string;
};

/**
 * The smallest task in the project. It proves the Trigger.dev worker is
 * connected. Later background work (weekly plan, queue drain, reports) uses
 * the same pattern: one exported task per job.
 */
export const personaCheck = task({
  id: 'persona-check',
  maxDuration: 60,
  run: async (payload: PersonaCheckPayload) => {
    const ranAt = new Date().toISOString();
    logger.info('Persona check ran', {
      brandId: payload.brandId ?? null,
      note: payload.note ?? null,
      ranAt,
    });

    return {
      ok: true,
      task: 'persona-check',
      ranAt,
      brandId: payload.brandId ?? null,
    };
  },
});
