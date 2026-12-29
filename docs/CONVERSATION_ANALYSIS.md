# Review a conversation

[CyberSaathi](../README.md) / [Documentation](README.md) / Use the product

Open **Personal safety tools → Check a conversation**. Remove personal details and paste one message per line. Use a fictional exchange to see why context matters.

> Your application was selected.
>
> Pay a registration fee today.
>
> Please verify this through our official office first.

## Reading the matches

The web checker examines up to 10,000 characters, normalises spacing and matches phrases in English, Malayalam and Manglish. It lists up to 20 matches in line order. Each excerpt starts at the beginning of the line and stops after 160 characters. A later match can fall outside the excerpt.

Read the surrounding lines. A warning quoted by a friend can match the same phrase as a suspicious request. A quiet result cannot establish a sender's identity. Editing drops old results and closing the section clears the review.

## Maintaining the rules

See [web matching](../apps/web/src/components/home/safetySignals.ts) and [shared wording](../packages/localisation/safety). Run the [web cases](../apps/web/src/components/home/safetySignals.test.ts) and [Android cases](../apps/android/app/src/test/java/com/cybersaathi/app/features/safety/SignalsTest.kt) when updating terms.

[Family sharing](EXCHANGE.md) · [Payment preview](PAYMENT_PROTECTION.md)
