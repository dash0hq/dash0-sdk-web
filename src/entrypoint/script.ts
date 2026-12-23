import { win, debug, warn, INIT_MESSAGE } from "../utils";

import { init as initApi } from "../api/init";
import { currentApi } from "../api/page";

type GlobalObject = {
  /**
   * Queued API calls. We will work through this queue during the initialization and then set it to `undefined`
   * afterward to signal completion
   */
  _q?: Array<IArguments>;
};

init();

function init(): void {
  debug(`${INIT_MESSAGE} (via Script)`);

  const globalObject: GlobalObject = (win as any)["dash0"] as GlobalObject;

  if (!globalObject) {
    warn("global 'dash0' not found. Did you use the correct Dash0 Web SDK initializer?");
    return;
  }

  if (!globalObject["_q"]) {
    warn("Dash0 Web SDK command queue not defined. Did you add the script tag multiple times to your website?");
    return;
  }

  processQueuedApiCalls(globalObject["_q"]);
  addApiCallAfterInitializationSupport();
}

function processQueuedApiCalls(apiCalls: Array<any>) {
  for (let i = 0, len = apiCalls.length; i < len; i++) {
    processQueuedApiCall(apiCalls[i]);
  }
}

function processQueuedApiCall(apiCall: IArguments) {
  const apiName = apiCall[0];
  const api = currentApi();
  const apiFn = apiName === "init" ? initApi : api[apiName as keyof typeof api];

  if (!apiFn) {
    warn("Unsupported Dash0 Web SDK api: ", apiCall[0]);
    return;
  }

  const args: any[] = [];
  for (let i = 1; i < apiCall.length; i++) {
    args.push(apiCall[i]);
  }

  Reflect.apply(apiFn, undefined, args);
}

function addApiCallAfterInitializationSupport() {
  (win as any)["dash0"] = function () {
    return processQueuedApiCall(arguments as any);
  };
}
