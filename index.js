
```javascript
const Anthropic = require("@anthropic-ai/sdk");
const readline = require("readline");

const client = new Anthropic();

// Crypto price data simulation
const cryptoPrices = {
  bitcoin: 45000,
  ethereum: 2500,
  cardano: 0.5,
  solana: 120,
  ripple: 0.8,
};

// User alerts configuration
const userAlerts = {};

// Tool definitions
const tools = [
  {
    name: "get_crypto_price",
    description:
      "Get the current price of a cryptocurrency. Supports bitcoin, ethereum, cardano, solana, and ripple.",
    input_schema: {
      type: "object",
      properties: {
        crypto: {
          type: "string",
          description:
            "The cryptocurrency symbol or name (bitcoin, ethereum, cardano, solana, ripple)",
        },
      },
      required: ["crypto"],
    },
  },
  {
    name: "set_price_alert",
    description:
      "Set a price alert for a cryptocurrency. You can set alerts for price increases or decreases.",
    input_schema: {
      type: "object",
      properties: {
        crypto: {
          type: "string",
          description: "The cryptocurrency to set an alert for",
        },
        alert_type: {
          type: "string",
          enum: ["above", "below"],
          description:
            "Set alert to trigger when price goes above or below the threshold",
        },
        price_threshold: {
          type: "number",
          description: "The price threshold for the alert",
        },
      },
      required: ["crypto", "alert_type", "price_threshold"],
    },
  },
  {
    name: "get_active_alerts",
    description: "Get all active price alerts that have been set",
    input_schema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
  {
    name: "simulate_price_change",
    description:
      "Simulate a price change for a cryptocurrency to test alerts",
    input_schema: {
      type: "object",
      properties: {
        crypto: {
          type: "string",
          description: "The cryptocurrency to simulate price change for",
        },
        new_price: {
          type: "number",
          description: "The new simulated price",
        },
      },
      required: ["crypto", "new_price"],
    },
  },
];

// Tool execution functions
function executeTool(toolName, toolInput) {
  switch (toolName) {
    case "get_crypto_price": {
      const crypto = toolInput.crypto.toLowerCase();
      if (cryptoPrices[crypto]) {
        return {
          success: true,
          price: cryptoPrices[crypto],
          crypto: crypto,
        };
      }
      return {
        success: false,
        error: `Cryptocurrency ${crypto} not found. Available: ${Object.keys(cryptoPrices).join(", ")}`,
      };
    }

    case "set_price_alert": {
      const crypto = toolInput.crypto.toLowerCase();
      if (!cryptoPrices[crypto]) {
        return {
          success: false,
          error: `Cryptocurrency ${crypto} not found`,
        };
      }

      if (!userAlerts[crypto]) {
        userAlerts[crypto] = [];
      }

      const alert = {
        id: Date.now(),
        type: toolInput.alert_type,
        threshold: toolInput.price_threshold,
        created: new Date().toISOString(),
      };

      userAlerts[crypto].push(alert);

      return {
        success: true,
        message: `Alert set for ${crypto}: price ${toolInput.alert_type} ${toolInput.price_threshold}`,
        alert_id: alert.id,
      };
    }

    case "get_active_alerts": {
      const alerts = [];
      for (const [crypto, cryptoAlerts] of Object.entries(userAlerts)) {
        for (const alert of cryptoAlerts) {
          alerts.push({
            crypto: crypto,
            type: alert.type,
            threshold: alert.threshold,
            id: alert.id,
          });
        }
      }

      if (alerts.length === 0) {
        return { success: true, alerts: [], message: "No active alerts" };
      }

      return { success: true, alerts: alerts };
    }

    case "simulate_price_change": {
      const crypto = toolInput.crypto.toLowerCase();
      if (!cryptoPrices[crypto]) {
        return {
          success: false,
          error: `Cryptocurrency ${crypto} not found`,
        };
      }

      const oldPrice = cryptoPrices[crypto];
      cryptoPrices[crypto] = toolInput.new_price;

      // Check if any alerts are triggered
      const triggeredAlerts = [];
      if (userAlerts[crypto]) {
        for (const alert of userAlerts[crypto]) {
          let triggered = false;
          if (
            alert.type === "above" &&
            toolInput.new_price >= alert.threshold &&
            oldPrice < alert.threshold
          ) {
            triggered = true;
          } else if (
            alert.type === "below" &&
            toolInput.new_price <= alert.threshold &&
            oldPrice > alert.threshold
          ) {
            triggered = true;
          }

          if (triggered) {
            triggeredAlerts.push({
              id: alert.id,
              type: alert.type,
              threshold: alert.threshold,
            });
          }
        }
      }

      return {
        success: true,
        old_price: oldPrice,
        new_price: toolInput.new_price,
        crypto: crypto,
        triggered_alerts: triggeredAlerts,
        message: `${crypto} price updated from ${oldPrice} to ${toolInput.new_price}`,
      };
    }

    default:
      return { success: false, error: `Unknown