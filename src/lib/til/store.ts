import 'server-only';
import { getUserDb } from '@/lib/supabase/db';
import { getCurrentUserId, requireCurrentUserId } from '@/lib/current-user';
import type { TilPost, TilPostSummary, TilTemplate, TilStatus, TilSeries } from './types';

// TIL은 계정별 저장이다 — 모든 조회/쓰기를 현재 로그인 사용자의 user_id로 좁힌다.
// 비로그인 조회는 빈 결과로 성공을 반환한다(로그인해야 자기 글이 보인다).
// 데이터 접근은 getUserDb()(로그인 본인 자격, RLS 적용)로 한다 — DB의 auth.uid()=user_id
// 정책이 격리를 강제하고, 아래 .eq('user_id', userId)가 앱 계층 방어를 겹친다(2겹).

export type TilRead<T> = { ok: true; data: T } | { ok: false; error: string };
export type TilWrite<T> = { ok: true; data: T } | { ok: false; error: string };

// 목록(카드, 초고함, 태그, 시리즈)은 본문을 쓰지 않는다. 26편의 본문과 컴파일된 코드는 약 4MB라
// 목록에서는 이 열만 읽고, 글 한 편을 열 때만 본문을 더 읽는다(2026-12-01 성능 개선).
const SUMMARY_COLUMNS =
  'id, slug, template, title, summary, self_check, understanding, blocked_points, tags, series_id, cover_image_url, status, published_at, created_at, updated_at' as const;
const POST_COLUMNS = `${SUMMARY_COLUMNS}, body_md, body_code` as const;

// snake_case DB 행 → camelCase 앱 타입. 컬럼 이름은 Task 1 마이그레이션과 일치.
function rowToSummary(row: Record<string, unknown>): TilPostSummary {
  return {
    id: row.id as string,
    slug: row.slug as string,
    template: row.template as TilTemplate,
    title: row.title as string,
    summary: (row.summary as string) ?? null,
    selfCheck: (row.self_check as string) ?? null,
    understanding: (row.understanding as number) ?? null,
    blockedPoints: (row.blocked_points as string) ?? null,
    tags: (row.tags as string[]) ?? [],
    seriesId: (row.series_id as string) ?? null,
    coverImageUrl: (row.cover_image_url as string) ?? null,
    status: row.status as TilStatus,
    publishedAt: (row.published_at as string) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function rowToPost(row: Record<string, unknown>): TilPost {
  return {
    ...rowToSummary(row),
    bodyMd: (row.body_md as string) ?? '',
    bodyCode: (row.body_code as string) ?? '',
  };
}

export async function listPublishedPosts(): Promise<TilRead<TilPostSummary[]>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: [] };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_post')
    .select(SUMMARY_COLUMNS)
    .eq('user_id', userId)
    .eq('status', 'published')
    .order('published_at', { ascending: false });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []).map(rowToSummary) };
}

export async function getPublishedPostBySlug(slug: string): Promise<TilRead<TilPost | null>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: null };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_post')
    .select(POST_COLUMNS)
    .eq('user_id', userId)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: data ? rowToPost(data) : null };
}

export async function getPostBySlugAnyStatus(slug: string): Promise<TilRead<TilPost | null>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: null };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_post')
    .select(POST_COLUMNS)
    .eq('user_id', userId)
    .eq('slug', slug)
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: data ? rowToPost(data) : null };
}

export async function listDraftPosts(): Promise<TilRead<TilPostSummary[]>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: [] };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_post')
    .select(SUMMARY_COLUMNS)
    .eq('user_id', userId)
    .eq('status', 'draft')
    .order('updated_at', { ascending: false });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []).map(rowToSummary) };
}

export async function listPublishedByTag(tag: string): Promise<TilRead<TilPostSummary[]>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: [] };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_post')
    .select(SUMMARY_COLUMNS)
    .eq('user_id', userId)
    .eq('status', 'published')
    .contains('tags', [tag])
    .order('published_at', { ascending: false });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []).map(rowToSummary) };
}

// upsert용 DB 행(snake_case). Server Action이 컴파일·검증을 끝낸 뒤 부른다.
export type TilPostRow = {
  id?: string;
  slug: string;
  template: TilTemplate;
  title: string;
  summary: string | null;
  body_md: string;
  body_code: string;
  self_check: string | null;
  understanding: number | null;
  blocked_points: string | null;
  tags: string[];
  series_id: string | null;
  cover_image_url: string | null;
  status: TilStatus;
  published_at: string | null;
};

export async function upsertPost(row: TilPostRow): Promise<TilWrite<{ slug: string }>> {
  const userId = await requireCurrentUserId();
  const db = await getUserDb();

  // 수정(id 존재)일 때는 그 글이 정말 이 사용자 것인지 먼저 확인한다 — id로 남의 글을
  // 갈아엎거나 소유권을 뺏는 것을 막는다(방어적 검사). RLS도 남의 행을 숨기지만, 앱
  // 계층에서 명시적 권한 오류를 돌려주기 위해 이 검사를 유지한다.
  if (row.id) {
    const { data: owned, error: ownErr } = await db
      .from('til_post')
      .select('user_id')
      .eq('id', row.id)
      .maybeSingle();
    if (ownErr) return { ok: false, error: ownErr.message };
    if (owned && (owned.user_id as string) !== userId) {
      return { ok: false, error: '이 글을 수정할 권한이 없습니다.' };
    }
  }

  const payload = { ...row, user_id: userId, updated_at: new Date().toISOString() };
  const { data, error } = await db
    .from('til_post')
    .upsert(payload, { onConflict: 'id' })
    .select('slug')
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: { slug: data.slug as string } };
}

export async function deletePost(id: string): Promise<TilWrite<void>> {
  const userId = await requireCurrentUserId();
  const db = await getUserDb();
  const { error } = await db
    .from('til_post')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: undefined };
}

export async function slugExists(slug: string, exceptId?: string): Promise<boolean> {
  // slug 유일성은 사용자별이다 — 다른 사용자가 같은 slug를 써도 충돌이 아니다.
  const userId = await getCurrentUserId();
  if (!userId) return false;

  const db = await getUserDb();
  let q = db.from('til_post').select('id').eq('user_id', userId).eq('slug', slug);
  if (exceptId) q = q.neq('id', exceptId);
  const { data } = await q.maybeSingle();
  return Boolean(data);
}

// 발행글의 published_at(timestamptz)을 서울 날짜(YYYY-MM-DD)로 변환한 목록.
// 잔디/streak 캘린더(TilStreak)가 소비한다. 같은 날 여러 편이면 날짜가 겹칠 수 있다.
export async function listPublishedDates(): Promise<TilRead<string[]>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: [] };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_post')
    .select('published_at')
    .eq('user_id', userId)
    .eq('status', 'published')
    .not('published_at', 'is', null);
  if (error) return { ok: false, error: error.message };
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' });
  const dates = (data ?? [])
    .map((r) => (r.published_at ? fmt.format(new Date(r.published_at as string)) : null))
    .filter((d): d is string => Boolean(d));
  return { ok: true, data: dates };
}

// snake_case til_series 행 → camelCase TilSeries.
function rowToSeries(row: Record<string, unknown>): TilSeries {
  return {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    description: (row.description as string) ?? null,
    createdAt: row.created_at as string,
  };
}

export async function listSeries(): Promise<TilRead<TilSeries[]>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: [] };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_series')
    .select('id, slug, title, description, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []).map(rowToSeries) };
}

export async function getSeriesBySlug(slug: string): Promise<TilRead<TilSeries | null>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: null };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_series')
    .select('id, slug, title, description, created_at')
    .eq('user_id', userId)
    .eq('slug', slug)
    .maybeSingle();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: data ? rowToSeries(data) : null };
}

export async function listPublishedBySeries(seriesId: string): Promise<TilRead<TilPostSummary[]>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: true, data: [] };

  const db = await getUserDb();
  const { data, error } = await db
    .from('til_post')
    .select(SUMMARY_COLUMNS)
    .eq('user_id', userId)
    .eq('status', 'published')
    .eq('series_id', seriesId)
    .order('published_at', { ascending: true });
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: (data ?? []).map(rowToSummary) };
}

export async function createSeries(title: string, slug: string): Promise<TilWrite<{ id: string }>> {
  const userId = await requireCurrentUserId();
  const db = await getUserDb();
  const { data, error } = await db
    .from('til_series')
    .insert({ user_id: userId, title, slug })
    .select('id')
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, data: { id: data.id as string } };
}
