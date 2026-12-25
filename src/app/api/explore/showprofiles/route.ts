import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { Project } from "@/models/projectModel";

const RANDOM_USER_COUNT = 6;

export async function GET() {
  try {
    await connect();

    const sampledUsers = await User.aggregate([
      { $sample: { size: RANDOM_USER_COUNT } },
      {
        $project: {
          _id: 1,
          username: 1,
          firstName: 1,
          lastName: 1,
          githubLink: 1,
          linkedinLink: 1,
          isVerified: 1,
          createdAt: 1,
        },
      },
    ]);

    if (sampledUsers.length === 0) {
      return NextResponse.json(
        { success: true, count: 0, users: [] },
        { status: 200 }
      );
    }

    const validUserObjectIds = sampledUsers
      .map((u) => String(u._id))
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const projects =
      validUserObjectIds.length > 0
        ? await Project.find({ userId: { $in: validUserObjectIds } })
            .sort({ createdAt: -1 })
            .select("_id userId title description techStack repoUrl liveUrl")
            .lean()
        : [];

    const projectsByUser = new Map<
      string,
      Array<{
        _id: string;
        title: string;
        description?: string;
        techStack?: string[];
        repoUrl?: string;
        liveUrl?: string;
      }>
    >();

    for (const proj of projects) {
      const key = String(proj.userId);
      const list = projectsByUser.get(key) ?? [];
      if (list.length < 2) {
        list.push({
          _id: String(proj._id),
          title: proj.title,
          description: proj.description,
          techStack: proj.techStack ?? [],
          repoUrl: proj.repoUrl,
          liveUrl: proj.liveUrl,
        });
        projectsByUser.set(key, list);
      }
    }

    const users = sampledUsers.slice(0, RANDOM_USER_COUNT).map((u) => {
      const idStr = String(u._id);
      return {
        _id: idStr,
        username: u.username ?? "",
        firstName: u.firstName ?? "",
        lastName: u.lastName ?? "",
        githubLink: u.githubLink ?? "",
        linkedinLink: u.linkedinLink ?? "",
        isVerified: Boolean(u.isVerified),
        createdAt: u.createdAt,
        projects: projectsByUser.get(idStr) ?? [],
      };
    });

    return NextResponse.json(
      {
        success: true,
        count: users.length,
        users,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/explore/showprofiles error:", error);
    return NextResponse.json(
      { error: "Failed to fetch random profiles." },
      { status: 500 }
    );
  }
}