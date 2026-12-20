/**
 * Module-local re-export pointing to the shared `rankingService`
 * in `frontend/src/api/services.js` so all Credentia pages share
 * one single source of truth for Developer 2's AI engines.
 */
export { DEFAULT_RANKING_USER_ID, rankingService as rankingApi } from "../../api/services";
