// Browser client for the Convex giftbox functions (convex/giftbox.ts).
// Uses the Convex HTTP API so the static GitHub Pages site needs no build step.
// The Convex URL is set in index.html as window.GIFTBOX_CONFIG.convexUrl;
// the literal below is only a fallback for standalone use.
(function () {
  var config = window.GIFTBOX_CONFIG || {};
  var convexUrl = (
    config.convexUrl || "https://scintillating-corgi-996.convex.cloud"
  ).replace(/\/$/, "");

  function callConvex(kind, path, args) {
    return fetch(convexUrl + "/api/" + kind, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: path, args: args || {}, format: "json" }),
    })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok || data.status !== "success") {
            throw new Error(
              data.errorMessage || "Convex request failed: " + response.status,
            );
          }
          return data.value;
        });
      })
      .catch(function (error) {
        if (window.Sentry && window.Sentry.captureException) {
          window.Sentry.captureException(error);
        }
        throw error;
      });
  }

  window.GiftBoxConvex = {
    convexUrl: convexUrl,
    saveConfiguration: function (configuration) {
      return callConvex("mutation", "giftbox:saveConfiguration", configuration);
    },
    listConfigurations: function (limit) {
      return callConvex("query", "giftbox:listConfigurations", {
        limit: limit || 20,
      });
    },
    addMessage: function (message) {
      return callConvex("mutation", "giftbox:addMessage", message);
    },
    listMessages: function (options) {
      return callConvex("query", "giftbox:listMessages", options || {});
    },
  };
})();
