drop extension if exists "pg_net";

drop trigger if exists "update_conversations_updated_at" on "public"."conversations";

drop trigger if exists "update_profiles_updated_at" on "public"."profiles";

drop policy "Managers and admins can view all messages" on "public"."conversation_messages";

drop policy "Users can insert messages for their conversations" on "public"."conversation_messages";

drop policy "Users can view messages of their conversations" on "public"."conversation_messages";

drop policy "Managers and admins can view all conversations" on "public"."conversations";

drop policy "Users can insert their own conversations" on "public"."conversations";

drop policy "Users can update their own conversations" on "public"."conversations";

drop policy "Users can view their own conversations" on "public"."conversations";

drop policy "Employees can view their own evaluations" on "public"."evaluations";

drop policy "Managers and admins can distinct evaluations" on "public"."evaluations";

drop policy "Admins and managers can insert notifications" on "public"."notifications";

drop policy "Users can delete their own notifications" on "public"."notifications";

drop policy "Users can update their own notifications" on "public"."notifications";

drop policy "Users can view their own notifications" on "public"."notifications";

drop policy "Managers and admins can view all profiles" on "public"."profiles";

drop policy "Users can insert their own profile" on "public"."profiles";

drop policy "Users can update their own profile" on "public"."profiles";

drop policy "Users can view their own profile" on "public"."profiles";

drop policy "Admins can manage roles" on "public"."user_roles";

drop policy "Admins can view all roles" on "public"."user_roles";

drop policy "Users can view their own role" on "public"."user_roles";

revoke delete on table "public"."conversation_messages" from "anon";

revoke insert on table "public"."conversation_messages" from "anon";

revoke references on table "public"."conversation_messages" from "anon";

revoke select on table "public"."conversation_messages" from "anon";

revoke trigger on table "public"."conversation_messages" from "anon";

revoke truncate on table "public"."conversation_messages" from "anon";

revoke update on table "public"."conversation_messages" from "anon";

revoke delete on table "public"."conversation_messages" from "authenticated";

revoke insert on table "public"."conversation_messages" from "authenticated";

revoke references on table "public"."conversation_messages" from "authenticated";

revoke select on table "public"."conversation_messages" from "authenticated";

revoke trigger on table "public"."conversation_messages" from "authenticated";

revoke truncate on table "public"."conversation_messages" from "authenticated";

revoke update on table "public"."conversation_messages" from "authenticated";

revoke delete on table "public"."conversation_messages" from "service_role";

revoke insert on table "public"."conversation_messages" from "service_role";

revoke references on table "public"."conversation_messages" from "service_role";

revoke select on table "public"."conversation_messages" from "service_role";

revoke trigger on table "public"."conversation_messages" from "service_role";

revoke truncate on table "public"."conversation_messages" from "service_role";

revoke update on table "public"."conversation_messages" from "service_role";

revoke delete on table "public"."conversations" from "anon";

revoke insert on table "public"."conversations" from "anon";

revoke references on table "public"."conversations" from "anon";

revoke select on table "public"."conversations" from "anon";

revoke trigger on table "public"."conversations" from "anon";

revoke truncate on table "public"."conversations" from "anon";

revoke update on table "public"."conversations" from "anon";

revoke delete on table "public"."conversations" from "authenticated";

revoke insert on table "public"."conversations" from "authenticated";

revoke references on table "public"."conversations" from "authenticated";

revoke select on table "public"."conversations" from "authenticated";

revoke trigger on table "public"."conversations" from "authenticated";

revoke truncate on table "public"."conversations" from "authenticated";

revoke update on table "public"."conversations" from "authenticated";

revoke delete on table "public"."conversations" from "service_role";

revoke insert on table "public"."conversations" from "service_role";

revoke references on table "public"."conversations" from "service_role";

revoke select on table "public"."conversations" from "service_role";

revoke trigger on table "public"."conversations" from "service_role";

revoke truncate on table "public"."conversations" from "service_role";

revoke update on table "public"."conversations" from "service_role";

revoke delete on table "public"."evaluations" from "anon";

revoke insert on table "public"."evaluations" from "anon";

revoke references on table "public"."evaluations" from "anon";

revoke select on table "public"."evaluations" from "anon";

revoke trigger on table "public"."evaluations" from "anon";

revoke truncate on table "public"."evaluations" from "anon";

revoke update on table "public"."evaluations" from "anon";

revoke delete on table "public"."evaluations" from "authenticated";

revoke insert on table "public"."evaluations" from "authenticated";

revoke references on table "public"."evaluations" from "authenticated";

revoke select on table "public"."evaluations" from "authenticated";

revoke trigger on table "public"."evaluations" from "authenticated";

revoke truncate on table "public"."evaluations" from "authenticated";

revoke update on table "public"."evaluations" from "authenticated";

revoke delete on table "public"."evaluations" from "service_role";

revoke insert on table "public"."evaluations" from "service_role";

revoke references on table "public"."evaluations" from "service_role";

revoke select on table "public"."evaluations" from "service_role";

revoke trigger on table "public"."evaluations" from "service_role";

revoke truncate on table "public"."evaluations" from "service_role";

revoke update on table "public"."evaluations" from "service_role";

revoke delete on table "public"."notifications" from "anon";

revoke insert on table "public"."notifications" from "anon";

revoke references on table "public"."notifications" from "anon";

revoke select on table "public"."notifications" from "anon";

revoke trigger on table "public"."notifications" from "anon";

revoke truncate on table "public"."notifications" from "anon";

revoke update on table "public"."notifications" from "anon";

revoke delete on table "public"."notifications" from "authenticated";

revoke insert on table "public"."notifications" from "authenticated";

revoke references on table "public"."notifications" from "authenticated";

revoke select on table "public"."notifications" from "authenticated";

revoke trigger on table "public"."notifications" from "authenticated";

revoke truncate on table "public"."notifications" from "authenticated";

revoke update on table "public"."notifications" from "authenticated";

revoke delete on table "public"."notifications" from "service_role";

revoke insert on table "public"."notifications" from "service_role";

revoke references on table "public"."notifications" from "service_role";

revoke select on table "public"."notifications" from "service_role";

revoke trigger on table "public"."notifications" from "service_role";

revoke truncate on table "public"."notifications" from "service_role";

revoke update on table "public"."notifications" from "service_role";

revoke delete on table "public"."profiles" from "anon";

revoke insert on table "public"."profiles" from "anon";

revoke references on table "public"."profiles" from "anon";

revoke select on table "public"."profiles" from "anon";

revoke trigger on table "public"."profiles" from "anon";

revoke truncate on table "public"."profiles" from "anon";

revoke update on table "public"."profiles" from "anon";

revoke delete on table "public"."profiles" from "authenticated";

revoke insert on table "public"."profiles" from "authenticated";

revoke references on table "public"."profiles" from "authenticated";

revoke select on table "public"."profiles" from "authenticated";

revoke trigger on table "public"."profiles" from "authenticated";

revoke truncate on table "public"."profiles" from "authenticated";

revoke update on table "public"."profiles" from "authenticated";

revoke delete on table "public"."profiles" from "service_role";

revoke insert on table "public"."profiles" from "service_role";

revoke references on table "public"."profiles" from "service_role";

revoke select on table "public"."profiles" from "service_role";

revoke trigger on table "public"."profiles" from "service_role";

revoke truncate on table "public"."profiles" from "service_role";

revoke update on table "public"."profiles" from "service_role";

revoke delete on table "public"."user_roles" from "anon";

revoke insert on table "public"."user_roles" from "anon";

revoke references on table "public"."user_roles" from "anon";

revoke select on table "public"."user_roles" from "anon";

revoke trigger on table "public"."user_roles" from "anon";

revoke truncate on table "public"."user_roles" from "anon";

revoke update on table "public"."user_roles" from "anon";

revoke delete on table "public"."user_roles" from "authenticated";

revoke insert on table "public"."user_roles" from "authenticated";

revoke references on table "public"."user_roles" from "authenticated";

revoke select on table "public"."user_roles" from "authenticated";

revoke trigger on table "public"."user_roles" from "authenticated";

revoke truncate on table "public"."user_roles" from "authenticated";

revoke update on table "public"."user_roles" from "authenticated";

revoke delete on table "public"."user_roles" from "service_role";

revoke insert on table "public"."user_roles" from "service_role";

revoke references on table "public"."user_roles" from "service_role";

revoke select on table "public"."user_roles" from "service_role";

revoke trigger on table "public"."user_roles" from "service_role";

revoke truncate on table "public"."user_roles" from "service_role";

revoke update on table "public"."user_roles" from "service_role";

alter table "public"."conversation_messages" drop constraint "conversation_messages_conversation_id_fkey";

alter table "public"."conversation_messages" drop constraint "conversation_messages_sender_type_check";

alter table "public"."conversations" drop constraint "conversations_satisfaction_score_check";

alter table "public"."evaluations" drop constraint "evaluations_employee_id_fkey";

alter table "public"."evaluations" drop constraint "evaluations_status_check";

alter table "public"."evaluations" drop constraint "evaluations_supervisor_id_fkey";

alter table "public"."notifications" drop constraint "notifications_type_check";

alter table "public"."profiles" drop constraint "profiles_user_id_fkey";

alter table "public"."profiles" drop constraint "profiles_user_id_key";

alter table "public"."user_roles" drop constraint "user_roles_user_id_fkey";

alter table "public"."user_roles" drop constraint "user_roles_user_id_role_key";

drop function if exists "public"."get_user_role"(_user_id uuid);

drop function if exists "public"."handle_new_user"();

drop function if exists "public"."has_role"(_user_id uuid, _role app_role);

drop function if exists "public"."update_updated_at_column"();

alter table "public"."conversation_messages" drop constraint "conversation_messages_pkey";

alter table "public"."conversations" drop constraint "conversations_pkey";

alter table "public"."evaluations" drop constraint "evaluations_pkey";

alter table "public"."notifications" drop constraint "notifications_pkey";

alter table "public"."profiles" drop constraint "profiles_pkey";

alter table "public"."user_roles" drop constraint "user_roles_pkey";

drop index if exists "public"."conversation_messages_pkey";

drop index if exists "public"."conversations_pkey";

drop index if exists "public"."evaluations_pkey";

drop index if exists "public"."idx_conversation_messages_conversation_id";

drop index if exists "public"."idx_conversation_messages_sent_at";

drop index if exists "public"."idx_conversations_created_at";

drop index if exists "public"."idx_conversations_customer_phone";

drop index if exists "public"."idx_conversations_user_id";

drop index if exists "public"."idx_evaluations_employee_id";

drop index if exists "public"."idx_notifications_created_at";

drop index if exists "public"."idx_notifications_user_id";

drop index if exists "public"."notifications_pkey";

drop index if exists "public"."profiles_pkey";

drop index if exists "public"."profiles_user_id_key";

drop index if exists "public"."user_roles_pkey";

drop index if exists "public"."user_roles_user_id_role_key";

drop table "public"."conversation_messages";

drop table "public"."conversations";

drop table "public"."evaluations";

drop table "public"."notifications";

drop table "public"."profiles";

drop table "public"."user_roles";

drop type "public"."app_role";

drop trigger if exists "on_auth_user_created" on "auth"."users";

drop policy "Avatar images are publicly accessible" on "storage"."objects";

drop policy "Users can delete their own avatar" on "storage"."objects";

drop policy "Users can update their own avatar" on "storage"."objects";

drop policy "Users can upload their own avatar" on "storage"."objects";


