// Writes public/save-to-gloss.shortcut, the iPhone and iPad shortcut. Run it with: npm run shortcut
// Apple only accepts it after it is signed on a Mac: see "The iPhone shortcut" in README.md.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG } from '../src/config.ts';

type Value = string | number | boolean | Value[] | { [key: string]: Value };

// ---- references to the results of earlier steps ----
const sharedInput = { Type: 'ExtensionInput' };
const variable = (name: string) => ({ Type: 'Variable', VariableName: name });
const resultOf = (id: string, name: string) => ({
  Type: 'ActionOutput',
  OutputUUID: id,
  OutputName: name,
});

const attachment = (value: Value) => ({
  Value: value,
  WFSerializationType: 'WFTextTokenAttachment',
});
const plainText = (text: string) => ({
  Value: { string: text, attachmentsByRange: {} },
  WFSerializationType: 'WFTextTokenString',
});
// U+FFFC marks the place in a text where the reference goes.
const asText = (value: Value) => ({
  Value: { string: '\uFFFC', attachmentsByRange: { '{0, 1}': value } },
  WFSerializationType: 'WFTextTokenString',
});

// ---- steps ----
const id = (number: number) => `61055000-0000-4000-8000-${String(number).padStart(12, '0')}`;
const step = (name: string, parameters: Record<string, Value>) => ({
  WFWorkflowActionIdentifier: `is.workflow.actions.${name}`,
  WFWorkflowActionParameters: parameters,
});
const HAS_VALUE = 100;
const HAS_NO_VALUE = 101;
const CONTAINS = 99;
const startIf = (group: string, condition: number, value: Value, words?: string) =>
  step('conditional', {
    GroupingIdentifier: group,
    WFControlFlowMode: 0,
    WFCondition: condition,
    WFInput: { Type: 'Variable', Variable: attachment(value) },
    ...(words && { WFConditionalActionString: words }),
  });
const otherwise = (group: string) =>
  step('conditional', { GroupingIdentifier: group, WFControlFlowMode: 1 });
const endIf = (group: string) =>
  step('conditional', { GroupingIdentifier: group, WFControlFlowMode: 2 });

const CODE = id(1);
const LINKS = id(2);
const PICTURES = id(3);
const PICTURE_TEXT = id(4);
const ANSWER = id(5);
const REPLY = id(6);
const IF_PICTURE = id(7);
const IF_NO_LINK = id(8);
const REPLY_TEXT = id(9);
const IF_ONLY_LINK = id(10);
const CLIPBOARD = id(11);
const PASSAGE = id(12);
const SECOND_REPLY = id(13);

const field = (key: string, value: Value) => ({
  WFItemType: 0, // text
  WFKey: plainText(key),
  WFValue: value,
});

const send = (id: string, passage: Value) =>
  step('downloadurl', {
    UUID: id,
    WFURL: `${CONFIG.url}/functions/v1/gloss`,
    WFHTTPMethod: 'POST',
    WFHTTPBodyType: 'JSON',
    WFJSONValues: {
      Value: {
        WFDictionaryFieldValueItems: [
          field('action', plainText('save')),
          field('code', asText(resultOf(CODE, 'Text'))),
          field('text', asText(passage)),
          field('link', asText(resultOf(LINKS, 'URLs'))),
          field('title', asText(variable('Title'))),
          field('pictureText', asText(variable('Picture text'))),
        ],
      },
      WFSerializationType: 'WFDictionaryFieldValue',
    },
  });
const setReply = (value: Value) =>
  step('setvariable', { WFVariableName: 'Reply', WFInput: attachment(value) });

const actions = [
  step('gettext', { UUID: CODE, WFTextActionText: '' }), // filled in by the question below
  step('detect.link', { UUID: LINKS, WFInput: asText(sharedInput) }),
  step('detect.images', { UUID: PICTURES, WFInput: attachment(sharedInput) }),
  // Medium shares a highlight as a picture. Its title and author are in there too.
  startIf(IF_PICTURE, HAS_VALUE, resultOf(PICTURES, 'Images')),
  step('extracttextfromimage', {
    UUID: PICTURE_TEXT,
    // Macs and iPhones use different names for the same field.
    imageFile: attachment(resultOf(PICTURES, 'Images')),
    WFImage: attachment(resultOf(PICTURES, 'Images')),
  }),
  step('setvariable', {
    WFVariableName: 'Picture text',
    WFInput: attachment(resultOf(PICTURE_TEXT, 'Text from Image')),
  }),
  otherwise(IF_PICTURE),
  startIf(IF_NO_LINK, HAS_NO_VALUE, resultOf(LINKS, 'URLs')),
  step('ask', {
    UUID: ANSWER,
    WFAskActionPrompt: 'Which article or book is this from? Paste its link or type its name.',
    WFInputType: 'Text',
  }),
  step('setvariable', {
    WFVariableName: 'Title',
    WFInput: attachment(resultOf(ANSWER, 'Provided Input')),
  }),
  endIf(IF_NO_LINK),
  endIf(IF_PICTURE),
  send(REPLY, sharedInput),
  step('gettext', {
    UUID: REPLY_TEXT,
    WFTextActionText: asText(resultOf(REPLY, 'Contents of URL')),
  }),
  setReply(resultOf(REPLY_TEXT, 'Text')),
  // A whole article was shared. The passage may have been copied just before.
  startIf(IF_ONLY_LINK, CONTAINS, resultOf(REPLY_TEXT, 'Text'), 'only a link'),
  step('getclipboard', { UUID: CLIPBOARD }),
  step('ask', {
    UUID: PASSAGE,
    WFAskActionPrompt: 'Which passage do you want to save? Text you copied is already filled in.',
    WFInputType: 'Text',
    WFAllowsMultilineText: true,
    WFAskActionDefaultAnswer: asText(resultOf(CLIPBOARD, 'Clipboard')),
  }),
  send(SECOND_REPLY, resultOf(PASSAGE, 'Provided Input')),
  setReply(resultOf(SECOND_REPLY, 'Contents of URL')),
  endIf(IF_ONLY_LINK),
  step('notification', {
    WFNotificationActionTitle: 'Gloss',
    WFNotificationActionBody: asText(variable('Reply')),
  }),
];

const shortcut = {
  WFWorkflowName: 'Save to Gloss',
  WFWorkflowActions: actions,
  WFWorkflowImportQuestions: [
    {
      ActionIndex: 0,
      Category: 'Parameter',
      ParameterKey: 'WFTextActionText',
      DefaultValue: '',
      Text: 'Paste the code you copied in Gloss.',
    },
  ],
  WFWorkflowTypes: ['ActionExtension'], // show it in the Share menu
  WFWorkflowInputContentItemClasses: [
    'WFStringContentItem',
    'WFRichTextContentItem',
    'WFURLContentItem',
    'WFImageContentItem',
    'WFSafariWebPageContentItem',
    'WFArticleContentItem',
  ],
  WFWorkflowOutputContentItemClasses: [],
  WFWorkflowHasShortcutInputVariables: true,
  WFWorkflowHasOutputFallback: false,
  // Without anything shared, it uses the text you copied.
  WFWorkflowNoInputBehavior: { Name: 'WFWorkflowNoInputBehaviorGetClipboard', Parameters: {} },
  WFWorkflowIcon: { WFWorkflowIconGlyphNumber: 61440, WFWorkflowIconStartColor: 463140863 },
  WFWorkflowClientVersion: '2700.0.4',
  WFWorkflowMinimumClientVersion: 900,
  WFWorkflowMinimumClientVersionString: '900',
};

// ---- Apple's property list format ----
const escapeXml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function toXml(value: Value): string {
  if (typeof value === 'string') return `<string>${escapeXml(value)}</string>`;
  if (typeof value === 'number') return `<integer>${value}</integer>`;
  if (typeof value === 'boolean') return `<${value}/>`;
  if (Array.isArray(value)) return `<array>${value.map(toXml).join('\n')}</array>`;
  const entries = Object.entries(value).map(
    ([key, item]) => `<key>${escapeXml(key)}</key>${toXml(item)}`,
  );
  return `<dict>${entries.join('\n')}</dict>`;
}

export const shortcutFile = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">${toXml(shortcut)}</plist>
`;

if (import.meta.main) {
  writeFileSync(join(import.meta.dirname, '../public/save-to-gloss.shortcut'), shortcutFile);
}
