// Generated from the Philadelphia Fed SPF error statistics. Do not hand-edit.
// Every number here is read straight out of their published tables.
const SPF = {
  "source": {
    "name": "Error Statistics for the Survey of Professional Forecasters",
    "publisher": "Federal Reserve Bank of Philadelphia, Real-Time Data Research Center",
    "author": "Tom Stark",
    "released": "2025-08-22",
    "realizations": "Bureau of Labor Statistics / BEA via Haver Analytics",
    "history_used": "Latest Vintage",
    "note": "The Philadelphia Fed paused updates to these statistics after the 2025 federal government shutdown; the latest release is 22 Aug 2025."
  },
  "total_forecasts": 563,
  "variables": {
    "CPI": {
      "label": "CPI inflation rate",
      "units": "percentage points per year",
      "transformation": "Level",
      "period": "1997:01-2023:01",
      "n": 105,
      "rows": [
        {
          "h": 1,
          "me": 0.21,
          "mae": 1.0,
          "rmse": 1.42,
          "vs_nochange": 0.53
        },
        {
          "h": 2,
          "me": 0.27,
          "mae": 1.6,
          "rmse": 2.35,
          "vs_nochange": 0.74
        },
        {
          "h": 3,
          "me": 0.27,
          "mae": 1.67,
          "rmse": 2.46,
          "vs_nochange": 0.78
        },
        {
          "h": 4,
          "me": 0.23,
          "mae": 1.66,
          "rmse": 2.47,
          "vs_nochange": 0.76
        },
        {
          "h": 5,
          "me": 0.2,
          "mae": 1.68,
          "rmse": 2.46,
          "vs_nochange": 0.81
        }
      ]
    },
    "UNEMP": {
      "label": "Unemployment rate",
      "units": "percentage points",
      "transformation": "Level",
      "period": "1985:01-2023:01",
      "n": 153,
      "rows": [
        {
          "h": 1,
          "me": -0.06,
          "mae": 0.13,
          "rmse": 0.3,
          "vs_nochange": 0.34
        },
        {
          "h": 2,
          "me": -0.05,
          "mae": 0.32,
          "rmse": 0.91,
          "vs_nochange": 0.79
        },
        {
          "h": 3,
          "me": -0.03,
          "mae": 0.46,
          "rmse": 1.06,
          "vs_nochange": 0.81
        },
        {
          "h": 4,
          "me": 0.0,
          "mae": 0.58,
          "rmse": 1.14,
          "vs_nochange": 0.78
        },
        {
          "h": 5,
          "me": 0.03,
          "mae": 0.7,
          "rmse": 1.25,
          "vs_nochange": 0.77
        }
      ]
    },
    "RGDP": {
      "label": "Real GDP growth",
      "units": "percentage points per year",
      "transformation": "Q/Q Growth Rate",
      "period": "1985:01-2023:01",
      "n": 152,
      "rows": [
        {
          "h": 1,
          "me": 0.48,
          "mae": 1.67,
          "rmse": 2.37,
          "vs_nochange": 0.35
        },
        {
          "h": 2,
          "me": 0.03,
          "mae": 2.04,
          "rmse": 3.85,
          "vs_nochange": 0.63
        },
        {
          "h": 3,
          "me": -0.0,
          "mae": 2.13,
          "rmse": 4.3,
          "vs_nochange": 0.72
        },
        {
          "h": 4,
          "me": -0.08,
          "mae": 2.1,
          "rmse": 4.35,
          "vs_nochange": 0.7
        },
        {
          "h": 5,
          "me": -0.08,
          "mae": 2.15,
          "rmse": 4.35,
          "vs_nochange": 0.72
        }
      ]
    },
    "TBILL": {
      "label": "3-month Treasury bill rate",
      "units": "percentage points",
      "transformation": "Level",
      "period": "1985:01-2023:01",
      "n": 153,
      "rows": [
        {
          "h": 1,
          "me": -0.04,
          "mae": 0.08,
          "rmse": 0.12,
          "vs_nochange": 0.28
        },
        {
          "h": 2,
          "me": -0.15,
          "mae": 0.29,
          "rmse": 0.46,
          "vs_nochange": 0.56
        },
        {
          "h": 3,
          "me": -0.27,
          "mae": 0.57,
          "rmse": 0.81,
          "vs_nochange": 0.72
        },
        {
          "h": 4,
          "me": -0.42,
          "mae": 0.83,
          "rmse": 1.15,
          "vs_nochange": 0.83
        },
        {
          "h": 5,
          "me": -0.57,
          "mae": 1.07,
          "rmse": 1.45,
          "vs_nochange": 0.91
        }
      ]
    }
  }
};

if (typeof module !== 'undefined') module.exports = { SPF };
