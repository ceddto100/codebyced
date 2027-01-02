// Rules for drafts, publishing and "Ced's Take", shared by every blog route.

// Posts saved before the `published` field existed count as published.
const PUBLIC_FILTER = { published: { $ne: false } };

// Drafts whose Ced's Take is still empty (null also matches a missing field).
const NEEDS_TAKE_FILTER = { published: false, cedsTake: { $in: [null, ''] } };

const EDITABLE_FIELDS = [
  'title', 'slug', 'author', 'excerpt', 'content', 'tags', 'coverImage', 'date', 'published', 'cedsTake'
];

const TAKE_REQUIRED = "Ced's Take must be filled in before this post can be published";
const TAKE_NOT_REMOVABLE = "Ced's Take can't be emptied while the post is published. Unpublish it first";

const hasTake = (take) => typeof take === 'string' && take.trim() !== '';

// Keeps only real post fields, so an update can't smuggle in operators like $set,
// and makes sure the two fields the publishing rule depends on have the right type.
const readPostFields = (body) => {
  const fields = {};
  EDITABLE_FIELDS.forEach((field) => {
    if (body && Object.prototype.hasOwnProperty.call(body, field)) fields[field] = body[field];
  });
  if (fields.published === 'true') fields.published = true;
  if (fields.published === 'false') fields.published = false;
  if ('published' in fields && typeof fields.published !== 'boolean') {
    throw new Error('published must be true or false');
  }
  if (fields.cedsTake === null) fields.cedsTake = '';
  if ('cedsTake' in fields) {
    if (typeof fields.cedsTake !== 'string') throw new Error("Ced's Take must be text");
    fields.cedsTake = fields.cedsTake.replace(/\r\n?/g, '\n').trim();
  }
  return fields;
};

// Returns why an update isn't allowed, or null. Posts that are already published
// with an empty take stay published and can still be edited.
const publishingError = (before, update) => {
  const isPublic = before.published !== false;
  const willBePublic = 'published' in update ? update.published : isPublic;
  const take = 'cedsTake' in update ? update.cedsTake : before.cedsTake;
  if (!willBePublic || hasTake(take)) return null;
  if (!isPublic) return TAKE_REQUIRED;
  return hasTake(before.cedsTake) ? TAKE_NOT_REMOVABLE : null;
};

module.exports = { PUBLIC_FILTER, NEEDS_TAKE_FILTER, hasTake, readPostFields, publishingError };
