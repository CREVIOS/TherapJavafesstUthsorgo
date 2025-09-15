#!/bin/bash

# Find and remove all .class files in the source directory
echo "Removing .class files from source directory..."
find src -name "*.class" -type f -delete

echo "All .class files have been removed from the source directory."
echo "Compiled classes will now be properly placed in the target directory."
