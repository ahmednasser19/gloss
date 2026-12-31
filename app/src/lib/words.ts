import { fold } from './text';

// Words that say little about what a passage means.
const COMMON = new Set(
  `about above after again against all also although always among and another any anything are around because been
  before being below between both but came can cannot come could did does doing don done down during each either
  else enough even ever every everything few first for from get gets getting give given goes going gone good got
  had has have having her here hers herself him himself his how however into isn its itself just keep kind know
  last least less let like little long made make makes making many may maybe might more most much must myself
  never new next nor not nothing now off often once one only onto other others our ours out over own people
  perhaps put quite rather really same say says see seem seems several shall she should since some someone
  something sometimes still such take than that the their them themselves then there these they thing things
  think this those though three through time times too two under until upon use used using very want was way
  ways well went were what when where whether which while who whole whom whose why will with within without
  won would yes yet you your yours yourself
  على في من الى إلى عن مع هذا هذه ذلك تلك التي الذي الذين كان كانت لكن حتى كما لأن بعد قبل كل بين ثم قد لم لن ما أن إن أو
  هو هي هم نحن أنت أنا غير عند منذ حيث أي أيضا`
    .split(/\s+/)
    .map(fold),
);
const MIN_LENGTH = 3;

export const isKeyword = (word: string) => word.length >= MIN_LENGTH && !COMMON.has(fold(word));

// The words that matter in a text, without case and accents. A word may appear more than once.
export const keywords = (text: string) =>
  (fold(text).match(/\p{L}[\p{L}\p{N}]*/gu) ?? []).filter(isKeyword);
