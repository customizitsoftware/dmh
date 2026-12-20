create or replace function public.finalize_expired_attempts(p_exam uuid)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare e public.exams; a public.exam_attempts; v_score numeric; v_total numeric; v_pct numeric; n integer := 0;
begin
  if not public.is_staff() then raise exception 'Only staff can finalise attempts'; end if;
  select * into e from public.exams where id = p_exam;
  if not found then raise exception 'Exam not found'; end if;
  for a in
    select * from public.exam_attempts
    where exam_id = p_exam and status = 'in_progress'
      and now() > started_at + make_interval(mins => e.duration_minutes) + interval '2 minutes'
  loop
    select coalesce(sum(case when (a.answers ->> q.id::text) = k.correct_option::text then q.marks else 0 end), 0),
           coalesce(sum(q.marks), 0)
      into v_score, v_total
    from public.exam_questions q
    join public.exam_question_keys k on k.question_id = q.id
    where q.exam_id = p_exam;
    v_pct := case when v_total > 0 then round(v_score / v_total * 100, 2) else 0 end;
    update public.exam_attempts set status = 'submitted', submitted_at = now() where id = a.id;
    insert into public.exam_results (attempt_id, exam_id, student_id, score, total, percentage, passed)
    values (a.id, p_exam, a.student_id, v_score, v_total, v_pct, v_pct >= e.pass_mark)
    on conflict (attempt_id) do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.finalize_expired_attempts(uuid) from public, anon;
grant execute on function public.finalize_expired_attempts(uuid) to authenticated;
