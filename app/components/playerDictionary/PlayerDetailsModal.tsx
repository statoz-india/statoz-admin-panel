"use client";

import { useEffect, useState } from "react";
import { Loader2, User, X } from "lucide-react";
import {
  playerTournaments,
  type Player,
  type PlayerDetails,
} from "@/app/models/player.model";
import { apiRequest } from "@/app/utils/apiRequest";

interface PlayerDetailsModalProps {
  /** The clicked row: names the popup while the full record loads. */
  player: Player;
  onClose: () => void;
}

function formatIst(iso: string | undefined): string {
  const date = new Date(iso ?? "");
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  })} IST`;
}

const visibility = (isVisible: boolean | undefined) =>
  isVisible === false ? "Hidden" : isVisible ? "Visible" : null;

const joinParts = (...parts: (string | number | null | undefined)[]) =>
  parts.filter((p) => p !== null && p !== undefined && p !== "").join(" · ");

export default function PlayerDetailsModal({
  player,
  onClose,
}: PlayerDetailsModalProps) {
  const [details, setDetails] = useState<PlayerDetails | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiRequest<PlayerDetails>(
      `/api/player-dictionary/${encodeURIComponent(player._id)}`,
      { method: "GET" },
      "Failed to load the player",
    )
      .then((result) => {
        if (!cancelled) setDetails(result);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load the player",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [player._id, attempt]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const retry = () => {
    setError("");
    setAttempt((n) => n + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="player-details-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-lg border border-zinc-800 bg-zinc-900"
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-6 py-4">
          <h2
            id="player-details-title"
            className="text-xl font-bold wrap-break-word text-white"
          >
            {details?.playerName ?? player.playerName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label="Close"
            className="rounded p-1 text-gray-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          {error ? (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
              <button
                type="button"
                onClick={retry}
                className="ml-3 underline hover:text-red-200"
              >
                Retry
              </button>
            </div>
          ) : details ? (
            <Details details={details} />
          ) : (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-400">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
              Loading player…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Details({ details }: { details: PlayerDetails }) {
  const images = details.playerImage ?? [];
  const cards = details.playerCards ?? [];
  const pics = details.playerProfilePics ?? [];
  const seasons = [...(details.seasonYear ?? [])].sort((a, b) =>
    a.season.localeCompare(b.season),
  );

  const fields: [string, string | null | undefined][] = [
    [
      "Tournament",
      playerTournaments(details)
        .map((t) => t.tournamentName || t.tournament)
        .join(", "),
    ],
    ["Abbreviation", details.playerAbbreviation],
    ["Code", details.playerCode],
    ["Sport", details.sports],
    ["Country", details.country],
    ["Country code", details.countryCode],
    ["Position", details.position],
    ["Role", details.role],
    ["Rating", details.rating],
    ["Trait", details.trait],
    ["Tier", details.tier],
    ["Created", formatIst(details.createdAt)],
    ["Updated", formatIst(details.updatedAt)],
    ["Player ID", details._id],
  ];

  return (
    <div className="space-y-6">
      {images.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {images.map((src, index) => (
            <a
              key={`${src}-${index}`}
              href={src}
              target="_blank"
              rel="noopener noreferrer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`${details.playerName}, image ${index + 1}`}
                className="h-32 w-32 rounded-lg bg-zinc-800 object-contain"
              />
            </a>
          ))}
        </div>
      ) : (
        <span className="flex h-24 w-24 items-center justify-center rounded-lg bg-zinc-800 text-gray-500">
          <User className="h-10 w-10" />
        </span>
      )}

      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="mt-0.5 text-sm break-all text-white">
              {value || "—"}
            </dd>
          </div>
        ))}
        <div className="sm:col-span-2">
          <dt className="text-xs text-gray-500">Description</dt>
          <dd className="mt-0.5 text-sm wrap-break-word whitespace-pre-wrap text-white">
            {details.description || "—"}
          </dd>
        </div>
      </dl>

      <LinkedList title="Teams by season" count={seasons.length}>
        {seasons.map(({ tournament, team, season }, index) => (
          <LinkedRow
            key={`${season}-${team?._id ?? index}-${index}`}
            image={team?.logo}
            title={team?.displayName || team?.name || "Removed team"}
            subtitle={joinParts(
              season,
              tournament?.tournament ?? "Removed tournament",
              team?.abbreviation,
            )}
          />
        ))}
      </LinkedList>

      <LinkedList title="Player cards" count={cards.length}>
        {cards.map((card) => (
          <LinkedRow
            key={card._id}
            image={card.image}
            title={card.name || card.shortName || card._id}
            subtitle={joinParts(
              card.playerId,
              card.teamAbbreviation,
              card.cardType,
              card.position,
              card.playerType,
              card.ratings != null ? `Rating ${card.ratings}` : null,
              card.finalRating != null ? `Final ${card.finalRating}` : null,
              card.coinValue != null ? `${card.coinValue} coins` : null,
              visibility(card.isVisible),
            )}
          />
        ))}
      </LinkedList>

      <LinkedList title="Profile pics" count={pics.length}>
        {pics.map((pic) => (
          <LinkedRow
            key={pic._id}
            image={pic.ppUrl}
            title={pic.ppName || pic.ppId || pic._id}
            subtitle={joinParts(
              pic.ppId,
              pic.teamAbbreviation,
              pic.coinValue != null ? `${pic.coinValue} coins` : null,
              visibility(pic.isVisible),
            )}
          />
        ))}
      </LinkedList>
    </div>
  );
}

function LinkedList({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-white">
        {title} ({count})
      </h3>
      {count > 0 ? (
        <ul className="divide-y divide-zinc-800 rounded-md border border-zinc-800">
          {children}
        </ul>
      ) : (
        <p className="text-sm text-gray-500">None</p>
      )}
    </section>
  );
}

function LinkedRow({
  image,
  title,
  subtitle,
}: {
  image?: string | null;
  title: string;
  subtitle: string;
}) {
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          className="h-10 w-10 shrink-0 rounded bg-zinc-800 object-contain"
        />
      ) : (
        <span className="h-10 w-10 shrink-0 rounded bg-zinc-800" />
      )}
      <div className="min-w-0">
        <p className="text-sm wrap-break-word text-white">{title}</p>
        <p className="text-xs wrap-break-word text-gray-400">{subtitle}</p>
      </div>
    </li>
  );
}
