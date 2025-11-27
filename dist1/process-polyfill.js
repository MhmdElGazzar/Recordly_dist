(() => {
  const globalObj = globalThis;
  const processObj = globalObj.process || {};
  const env = processObj.env || {};

  if (!env.NODE_ENV) {
    env.NODE_ENV = 'production';
  }

  processObj.env = env;
  globalObj.process = processObj;
})();



